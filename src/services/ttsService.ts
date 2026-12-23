import { PlaybackSpeed } from '../types';
import { ArticleAudioAsset } from '../data/audioManifest';

export interface VoiceOption {
  voiceURI: string;
  name: string;
  lang: string;
  qualityScore: number;
}

export const NEURAL_VOICE_URI = '__neural_mp3__';

const PREFERRED_VOICE_KEYWORDS = [
  'aria online',
  'jenny online',
  'guy online',
  'ava (enhanced)',
  'ava',
  'samantha (enhanced)',
  'samantha',
  'natural',
  'google us english',
  'siri',
  'daniel',
  'karen',
  'alex',
];

function scoreVoice(voice: SpeechSynthesisVoice): number {
  const lang = voice.lang.toLowerCase();
  if (!lang.startsWith('en')) return -1;

  let score = 0;
  if (lang === 'en-us' || lang === 'en_us') score += 30;
  else if (lang === 'en-gb' || lang === 'en_gb') score += 22;
  else if (lang === 'en-au' || lang === 'en-ca') score += 16;
  else score += 10;

  const nameLower = voice.name.toLowerCase();
  PREFERRED_VOICE_KEYWORDS.forEach((kw, idx) => {
    if (nameLower.includes(kw)) {
      score += 100 - idx * 5;
    }
  });

  if (nameLower.includes('enhanced') || nameLower.includes('premium')) {
    score += 25;
  }
  if (voice.localService) {
    score += 4;
  }
  return score;
}

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function getEnglishVoices(): VoiceOption[] {
  if (!isTtsSupported()) return [];
  const raw = window.speechSynthesis.getVoices();
  const scored: VoiceOption[] = [];
  const seen = new Set<string>();

  for (const v of raw) {
    const q = scoreVoice(v);
    if (q < 0) continue;
    const key = v.voiceURI || `${v.name}-${v.lang}`;
    if (seen.has(key)) continue;
    seen.add(key);
    scored.push({
      voiceURI: v.voiceURI,
      name: v.name,
      lang: v.lang,
      qualityScore: q,
    });
  }

  return scored.sort((a, b) => b.qualityScore - a.qualityScore);
}

export function resolveVoice(preferredUri?: string): SpeechSynthesisVoice | null {
  if (!isTtsSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (preferredUri && preferredUri !== NEURAL_VOICE_URI) {
    const exact = voices.find((v) => v.voiceURI === preferredUri);
    if (exact) return exact;
  }
  const ranked = getEnglishVoices();
  if (ranked.length === 0) return null;
  return voices.find((v) => v.voiceURI === ranked[0].voiceURI) ?? null;
}

export function subscribeVoicesChanged(cb: () => void): () => void {
  if (!isTtsSupported()) return () => {};
  const synth = window.speechSynthesis;
  const handler = () => cb();
  if (typeof synth.addEventListener === 'function') {
    synth.addEventListener('voiceschanged', handler);
    return () => synth.removeEventListener('voiceschanged', handler);
  }
  synth.onvoiceschanged = handler;
  return () => {
    synth.onvoiceschanged = null;
  };
}

function setAudioPreservesPitch(audio: HTMLAudioElement) {
  const el = audio as HTMLAudioElement & {
    preservesPitch?: boolean;
    mozPreservesPitch?: boolean;
    webkitPreservesPitch?: boolean;
  };
  el.preservesPitch = true;
  el.mozPreservesPitch = true;
  el.webkitPreservesPitch = true;
}

function buildOnlineAudioTtsUrl(text: string): string {
  // 公開英語發音音檔備援（type=2 為美式英語，無 Referer 封鎖，供自訂文章與無詞典音檔的單字使用）
  return `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(text)}&type=2`;
}

export interface SentenceRange {
  startIdx: number;
  endIdx: number;
}

export type LoopMode = 'none' | 'all' | 'paragraph' | 'sentence';

export interface SentencePlaybackCallbacks {
  onSentenceStart: (flatIndex: number) => void;
  onShadowingPause?: (flatIndex: number, pauseMs: number) => void;
  onComplete: () => void;
  onError?: (message: string) => void;
}

/**
 * 雙引擎逐句朗讀控制器：
 * 1. 優先使用預先產製的高音質真人神經網路 MP3（HTML5 Audio + 逐句精準時間軸），
 *    在 Edge、Safari（電腦/手機）與任何內嵌預覽視窗都能 100% 穩定發聲，並即時支援 0.6x–1.4x 變速。
 * 2. 自訂文章或使用者切換至系統語音時，使用修復版 Web Speech API（避免 cancel/speak 競爭與 GC 中斷），
 *    若偵測到瀏覽器系統語音靜音空跑，會自動無縫切換至線上 HTML5 Audio 朗讀！
 */
export class SentenceTtsController {
  private sessionId = 0;
  private pauseTimer: number | null = null;
  private syncInterval: number | null = null;
  private isPlaying = false;
  private isInShadowingPause = false;

  private sentences: string[] = [];
  private paragraphRanges: SentenceRange[] = [];
  private audioAsset: ArticleAudioAsset | null = null;
  private currentIndex = 0;
  private speed: PlaybackSpeed = 1.0;
  private loopMode: LoopMode = 'none';
  private shadowingPauseMode = false;
  private preferredVoiceUri = NEURAL_VOICE_URI;
  private callbacks: SentencePlaybackCallbacks | null = null;

  // 保持強參照，避免 Chromium / Safari GC 回收導致無聲或漏發 onend
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  // 共用單一 HTMLAudioElement，確保 iOS Safari 在使用者點擊解鎖後可持續切換句子與重播
  private audioEl: HTMLAudioElement | null = null;
  private activeEngine: 'mp3' | 'speech' | 'online-audio' = 'mp3';
  private loadedMp3Src = '';

  private getAudioElement(): HTMLAudioElement {
    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.preload = 'auto';
      setAudioPreservesPitch(this.audioEl);
    }
    return this.audioEl;
  }

  public getPlaying(): boolean {
    return this.isPlaying;
  }

  public getCurrentIndex(): number {
    return this.currentIndex;
  }

  public configure(opts: {
    speed?: PlaybackSpeed;
    loopMode?: LoopMode;
    shadowingPauseMode?: boolean;
    preferredVoiceUri?: string;
  }) {
    const speedChanged = opts.speed !== undefined && opts.speed !== this.speed;
    const voiceChanged =
      opts.preferredVoiceUri !== undefined &&
      opts.preferredVoiceUri !== this.preferredVoiceUri;

    if (opts.speed !== undefined) this.speed = opts.speed;
    if (opts.loopMode !== undefined) this.loopMode = opts.loopMode;
    if (opts.shadowingPauseMode !== undefined) {
      this.shadowingPauseMode = opts.shadowingPauseMode;
    }
    if (opts.preferredVoiceUri !== undefined) {
      this.preferredVoiceUri = opts.preferredVoiceUri;
    }

    if (!this.isPlaying) return;

    // 若切換人聲引擎，重新從目前句子開始播放
    if (voiceChanged && this.callbacks) {
      this.play(
        this.sentences,
        this.currentIndex,
        this.callbacks,
        this.audioAsset,
        this.paragraphRanges
      );
      return;
    }

    // 速度變更：MP3 / 線上音檔可即時無縫調速；Web Speech 則重播當句
    if (speedChanged) {
      if (this.activeEngine === 'mp3' || this.activeEngine === 'online-audio') {
        if (this.audioEl) {
          this.audioEl.playbackRate = this.speed;
          setAudioPreservesPitch(this.audioEl);
        }
      } else {
        this.restartCurrentSpeechSentence();
      }
    }
  }

  public play(
    sentences: string[],
    startIndex: number,
    callbacks: SentencePlaybackCallbacks,
    audioAsset?: ArticleAudioAsset | null,
    paragraphRanges?: SentenceRange[]
  ) {
    if (sentences.length === 0) return;

    this.clearTimers();
    this.stopAudioElement();
    this.sessionId += 1;
    const sid = this.sessionId;

    this.sentences = sentences;
    this.paragraphRanges =
      paragraphRanges && paragraphRanges.length > 0
        ? paragraphRanges
        : [{ startIdx: 0, endIdx: sentences.length - 1 }];
    this.audioAsset = audioAsset ?? null;
    this.currentIndex = Math.max(0, Math.min(startIndex, sentences.length - 1));
    this.callbacks = callbacks;
    this.isPlaying = true;
    this.isInShadowingPause = false;

    const wantNeuralMp3 =
      Boolean(this.audioAsset) &&
      (!this.preferredVoiceUri || this.preferredVoiceUri === NEURAL_VOICE_URI);

    if (wantNeuralMp3 && this.audioAsset) {
      this.activeEngine = 'mp3';
      this.playMp3Track(sid, this.audioAsset, this.currentIndex);
    } else if (isTtsSupported()) {
      this.activeEngine = 'speech';
      this.startSpeechPlayback(sid);
    } else {
      this.activeEngine = 'online-audio';
      this.playOnlineAudioSentence(sid);
    }
  }

  private getCurrentParagraphRange(): SentenceRange {
    const found = this.paragraphRanges.find(
      (r) => this.currentIndex >= r.startIdx && this.currentIndex <= r.endIdx
    );
    return found ?? { startIdx: 0, endIdx: Math.max(0, this.sentences.length - 1) };
  }

  private resolveNextIndex(): number | null {
    if (this.loopMode === 'sentence') {
      return this.currentIndex;
    }
    if (this.loopMode === 'paragraph') {
      const range = this.getCurrentParagraphRange();
      return this.currentIndex < range.endIdx
        ? this.currentIndex + 1
        : range.startIdx;
    }
    if (this.currentIndex + 1 < this.sentences.length) {
      return this.currentIndex + 1;
    }
    if (this.loopMode === 'all') {
      return 0;
    }
    return null;
  }

  public stop() {
    this.clearTimers();
    this.sessionId += 1;
    this.isPlaying = false;
    this.isInShadowingPause = false;
    this.currentUtterance = null;
    this.stopAudioElement();
    if (isTtsSupported() && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
      window.speechSynthesis.cancel();
    }
  }

  // =========================================================
  // 引擎 1：內建真人神經網路 MP3 + 逐句時間軸同步
  // =========================================================
  private playMp3Track(
    sid: number,
    asset: ArticleAudioAsset,
    startIndex: number
  ) {
    const audio = this.getAudioElement();
    const timing = asset.sentences[startIndex] ?? { startSec: 0, endSec: asset.totalSec };

    const targetSrc = asset.src;
    const needLoad = this.loadedMp3Src !== targetSrc;

    audio.onended = () => {
      if (sid !== this.sessionId || !this.isPlaying) return;
      const nextIdx = this.resolveNextIndex();
      if (nextIdx !== null) {
        this.seekAndPlayMp3(sid, asset, nextIdx);
        return;
      }
      this.clearTimers();
      this.isPlaying = false;
      this.callbacks?.onComplete();
    };

    audio.onerror = () => {
      if (sid !== this.sessionId || !this.isPlaying) return;
      // 若 MP3 載入失敗，自動備援到線上音訊朗讀
      this.activeEngine = 'online-audio';
      this.playOnlineAudioSentence(sid);
    };

    if (needLoad) {
      this.loadedMp3Src = targetSrc;
      audio.src = targetSrc;
    }

    audio.playbackRate = this.speed;
    audio.volume = 1.0;
    setAudioPreservesPitch(audio);

    this.callbacks?.onSentenceStart(startIndex);

    const startPlaybackAtTiming = () => {
      if (sid !== this.sessionId || !this.isPlaying) return;
      try {
        audio.currentTime = Math.max(0, timing.startSec);
      } catch {
        // 部分瀏覽器尚未就緒時於 loadedmetadata 補設
      }
      audio.playbackRate = this.speed;
      setAudioPreservesPitch(audio);
      audio
        .play()
        .then(() => {
          if (sid !== this.sessionId || !this.isPlaying) return;
          this.startMp3SyncLoop(sid, asset);
        })
        .catch(() => {
          if (sid !== this.sessionId || !this.isPlaying) return;
          this.isPlaying = false;
          this.callbacks?.onError?.('瀏覽器封鎖了音訊播放，請再點擊一次「播放朗讀」。');
        });
    };

    if (needLoad && audio.readyState < 1 && timing.startSec > 0) {
      const onMeta = () => {
        audio.removeEventListener('loadedmetadata', onMeta);
        startPlaybackAtTiming();
      };
      audio.addEventListener('loadedmetadata', onMeta);
      audio.load();
      // 同步呼叫一次 play() 解鎖 iOS Safari 音訊手勢
      audio.play().catch(() => {});
    } else {
      startPlaybackAtTiming();
    }
  }

  private seekAndPlayMp3(
    sid: number,
    asset: ArticleAudioAsset,
    sentenceIdx: number
  ) {
    if (sid !== this.sessionId || !this.isPlaying) return;
    const audio = this.getAudioElement();
    const timing = asset.sentences[sentenceIdx];
    if (!timing) return;
    this.currentIndex = sentenceIdx;
    this.isInShadowingPause = false;
    this.callbacks?.onSentenceStart(sentenceIdx);
    audio.currentTime = Math.max(0, timing.startSec);
    audio.playbackRate = this.speed;
    setAudioPreservesPitch(audio);
    audio.play().catch(() => {});
  }

  private startMp3SyncLoop(sid: number, asset: ArticleAudioAsset) {
    if (this.syncInterval !== null) {
      window.clearInterval(this.syncInterval);
    }

    this.syncInterval = window.setInterval(() => {
      if (sid !== this.sessionId || !this.isPlaying || !this.audioEl) return;
      if (this.isInShadowingPause) return;

      const t = this.audioEl.currentTime;
      const activeTiming = asset.sentences[this.currentIndex];
      if (!activeTiming) return;

      // 抵達目前句子尾端
      if (t >= activeTiming.endSec - 0.04) {
        if (this.shadowingPauseMode) {
          // 跟讀停頓模式：暫停音檔，讓使用者開口跟唸這一句
          this.isInShadowingPause = true;
          this.audioEl.pause();
          const sentenceDurMs =
            ((activeTiming.endSec - activeTiming.startSec) / this.speed) * 1000;
          const pauseMs = Math.min(6500, Math.max(1800, Math.round(sentenceDurMs * 0.95)));
          this.callbacks?.onShadowingPause?.(this.currentIndex, pauseMs);

          this.pauseTimer = window.setTimeout(() => {
            if (sid !== this.sessionId || !this.isPlaying) return;
            const nextIdx = this.resolveNextIndex();
            if (nextIdx !== null) {
              this.seekAndPlayMp3(sid, asset, nextIdx);
            } else {
              this.clearTimers();
              this.isPlaying = false;
              this.isInShadowingPause = false;
              this.callbacks?.onComplete();
            }
          }, pauseMs);
          return;
        }

        if (this.loopMode === 'sentence') {
          this.audioEl.currentTime = Math.max(0, activeTiming.startSec);
          return;
        }

        if (this.loopMode === 'paragraph') {
          const paraRange = this.getCurrentParagraphRange();
          if (this.currentIndex >= paraRange.endIdx) {
            this.seekAndPlayMp3(sid, asset, paraRange.startIdx);
            return;
          }
        }

        // 一般連續播放：更新目前高亮句子索引
        const nextIdx = asset.sentences.findIndex(
          (s, i) => i >= this.currentIndex && t < s.endSec - 0.04
        );
        if (nextIdx >= 0 && nextIdx !== this.currentIndex) {
          this.currentIndex = nextIdx;
          this.callbacks?.onSentenceStart(nextIdx);
        }
      }
    }, 60);
  }

  // =========================================================
  // 引擎 2：修復版 Web Speech API（附靜音空跑偵測與自動切換）
  // =========================================================
  private startSpeechPlayback(sid: number) {
    const synth = window.speechSynthesis;
    if (synth.paused) {
      synth.resume();
    }
    // 重要修復：只在真的有佇列時才 cancel，且延遲 90ms 再 speak，避免 Windows Edge/Chromium 靜音吞字
    if (synth.speaking || synth.pending) {
      synth.cancel();
      this.pauseTimer = window.setTimeout(() => {
        if (sid === this.sessionId && this.isPlaying) {
          this.speakCurrentWebSpeech(sid);
        }
      }, 90);
    } else {
      this.speakCurrentWebSpeech(sid);
    }
  }

  private restartCurrentSpeechSentence() {
    if (!this.isPlaying || !this.callbacks) return;
    this.clearTimers();
    this.sessionId += 1;
    const sid = this.sessionId;
    window.speechSynthesis.cancel();
    this.pauseTimer = window.setTimeout(() => {
      if (sid === this.sessionId && this.isPlaying) {
        this.speakCurrentWebSpeech(sid);
      }
    }, 90);
  }

  private speakCurrentWebSpeech(sid: number) {
    if (sid !== this.sessionId || !this.isPlaying) return;
    const text = this.sentences[this.currentIndex];
    if (!text) {
      this.isPlaying = false;
      this.callbacks?.onComplete();
      return;
    }

    this.callbacks?.onSentenceStart(this.currentIndex);

    const utterance = new SpeechSynthesisUtterance(text);
    this.currentUtterance = utterance;

    const voice = resolveVoice(this.preferredVoiceUri);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = 'en-US';
    }
    utterance.rate = this.speed;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    const startedAt = Date.now();
    const wordCount = text.trim().split(/\s+/).filter(Boolean).length;

    utterance.onend = () => {
      if (this.currentUtterance === utterance) {
        this.currentUtterance = null;
      }
      if (sid !== this.sessionId || !this.isPlaying) return;
      const elapsedMs = Date.now() - startedAt;

      // 偵測「系統語音靜音空跑」：超過 4 個字的句子不到 320ms 就結束
      if (wordCount >= 4 && elapsedMs < 320) {
        if (this.audioAsset) {
          this.activeEngine = 'mp3';
          this.playMp3Track(sid, this.audioAsset, this.currentIndex);
        } else {
          this.activeEngine = 'online-audio';
          this.playOnlineAudioSentence(sid);
        }
        return;
      }

      const advance = () => {
        if (sid !== this.sessionId || !this.isPlaying) return;
        const nextIdx = this.resolveNextIndex();
        if (nextIdx !== null) {
          this.currentIndex = nextIdx;
          this.speakCurrentWebSpeech(sid);
        } else {
          this.isPlaying = false;
          this.currentUtterance = null;
          this.callbacks?.onComplete();
        }
      };

      if (this.shadowingPauseMode) {
        const pauseMs = Math.min(6500, Math.max(1800, Math.round(elapsedMs * 0.95)));
        this.callbacks?.onShadowingPause?.(this.currentIndex, pauseMs);
        this.pauseTimer = window.setTimeout(advance, pauseMs);
      } else {
        this.pauseTimer = window.setTimeout(advance, 180);
      }
    };

    utterance.onerror = (evt) => {
      if (sid !== this.sessionId) return;
      if (evt.error === 'canceled' || evt.error === 'interrupted') return;
      // 系統語音出錯時優先回退內建真人 MP3，再退線上音訊
      this.currentUtterance = null;
      if (this.audioAsset) {
        this.activeEngine = 'mp3';
        this.playMp3Track(sid, this.audioAsset, this.currentIndex);
      } else {
        this.activeEngine = 'online-audio';
        this.playOnlineAudioSentence(sid);
      }
    };

    window.speechSynthesis.speak(utterance);
  }

  // =========================================================
  // 引擎 3：線上 HTML5 Audio 逐句朗讀（自訂文章或系統語音失效時的可靠備援）
  // =========================================================
  private playOnlineAudioSentence(sid: number) {
    if (sid !== this.sessionId || !this.isPlaying) return;
    const text = this.sentences[this.currentIndex];
    if (!text) {
      this.isPlaying = false;
      this.callbacks?.onComplete();
      return;
    }

    this.callbacks?.onSentenceStart(this.currentIndex);
    const audio = this.getAudioElement();
    this.loadedMp3Src = '';
    audio.src = buildOnlineAudioTtsUrl(text);
    audio.playbackRate = this.speed;
    audio.volume = 1.0;
    setAudioPreservesPitch(audio);

    const startedAt = Date.now();

    audio.onended = () => {
      if (sid !== this.sessionId || !this.isPlaying) return;
      const elapsedMs = Math.max(1200, Date.now() - startedAt);
      const advance = () => {
        if (sid !== this.sessionId || !this.isPlaying) return;
        const nextIdx = this.resolveNextIndex();
        if (nextIdx !== null) {
          this.currentIndex = nextIdx;
          this.playOnlineAudioSentence(sid);
        } else {
          this.isPlaying = false;
          this.callbacks?.onComplete();
        }
      };

      if (this.shadowingPauseMode) {
        const pauseMs = Math.min(6500, Math.max(1800, Math.round(elapsedMs * 0.95)));
        this.callbacks?.onShadowingPause?.(this.currentIndex, pauseMs);
        this.pauseTimer = window.setTimeout(advance, pauseMs);
      } else {
        this.pauseTimer = window.setTimeout(advance, 180);
      }
    };

    audio.onerror = () => {
      if (sid !== this.sessionId || !this.isPlaying) return;
      this.isPlaying = false;
      this.callbacks?.onError?.('無法載入語音音檔，請確認網路連線或切換其他發音人聲。');
    };

    audio.play().catch(() => {
      if (sid !== this.sessionId || !this.isPlaying) return;
      this.isPlaying = false;
      this.callbacks?.onError?.('瀏覽器封鎖了自動播放，請再次點擊「播放朗讀」。');
    });
  }

  private stopAudioElement() {
    if (!this.audioEl) return;
    this.audioEl.onended = null;
    this.audioEl.onerror = null;
    try {
      this.audioEl.pause();
    } catch {
      // 忽略
    }
  }

  private clearTimers() {
    if (this.pauseTimer !== null) {
      window.clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
    if (this.syncInterval !== null) {
      window.clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }
}

let wordAudioEl: HTMLAudioElement | null = null;
let lastWordUtterance: SpeechSynthesisUtterance | null = null;

/**
 * 單字或短語快速發音：
 * 1. 優先使用詞典真人 MP3（若有）
 * 2. 其次使用可靠的美式英語 HTML5 Audio 音檔（保證在 Edge / Safari / 預覽視窗都有聲）
 * 3. 最後回退至修復版 Web Speech API
 */
export function speakPronunciation(
  text: string,
  audioUrl?: string,
  preferredVoiceUri?: string,
  rate: number = 0.92
) {
  const cleanText = text.trim();
  if (!cleanText) return;

  if (!wordAudioEl) {
    wordAudioEl = new Audio();
  }
  wordAudioEl.pause();

  const tryOnlineWordAudio = () => {
    if (!wordAudioEl) return;
    wordAudioEl.src = buildOnlineAudioTtsUrl(cleanText);
    wordAudioEl.playbackRate = Math.min(1.2, Math.max(0.7, rate));
    setAudioPreservesPitch(wordAudioEl);
    wordAudioEl.play().catch(() => {
      speakViaSpeechSynthesis(cleanText, preferredVoiceUri, rate);
    });
  };

  if (audioUrl) {
    wordAudioEl.src = audioUrl;
    wordAudioEl.playbackRate = 1.0;
    wordAudioEl.play().catch(tryOnlineWordAudio);
    return;
  }

  tryOnlineWordAudio();
}

function speakViaSpeechSynthesis(
  text: string,
  preferredVoiceUri?: string,
  rate: number = 0.92
) {
  if (!isTtsSupported()) return;
  const synth = window.speechSynthesis;
  const runSpeak = () => {
    const utterance = new SpeechSynthesisUtterance(text);
    lastWordUtterance = utterance;
    const voice = resolveVoice(preferredVoiceUri);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = 'en-US';
    }
    utterance.rate = rate;
    utterance.volume = 1.0;
    utterance.onend = () => {
      if (lastWordUtterance === utterance) lastWordUtterance = null;
    };
    synth.speak(utterance);
  };

  if (synth.speaking || synth.pending) {
    synth.cancel();
    window.setTimeout(runSpeak, 80);
  } else {
    runSpeak();
  }
}
