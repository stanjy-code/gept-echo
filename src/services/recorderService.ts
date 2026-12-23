// 跨瀏覽器（Safari iOS/macOS & Edge Windows/Mobile）錄音與語音辨識引擎

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string; confidence: number };
    };
  };
}

interface SpeechRecognitionErrorLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorLike) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function getRecorderCapabilities() {
  const hasMediaRecorder =
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined';

  const hasSpeechRecognition = getSpeechRecognitionCtor() !== null;
  const isSecureContext =
    typeof window !== 'undefined' ? window.isSecureContext : false;

  return {
    hasMediaRecorder,
    hasSpeechRecognition,
    isSecureContext,
  };
}

export function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) {
    return '';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4;codecs=mp4a.40.2',
    'audio/mp4',
    'audio/aac',
    'audio/ogg;codecs=opus',
  ];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) {
        return mime;
      }
    } catch {
      // 忽略單一格式探測失敗
    }
  }
  return '';
}

export interface RecordingResult {
  audioBlob?: Blob;
  audioMimeType?: string;
  transcript: string;
  durationSec: number;
  recognitionWarning?: string;
}

export interface RecordingCallbacks {
  onVolume: (level: number) => void;
  onInterimTranscript: (fullText: string) => void;
  onWarning?: (msg: string) => void;
}

export class SpeakingRecorderSession {
  private mediaStream: MediaStream | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private mimeType = '';

  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private rafId: number | null = null;

  private recognition: SpeechRecognitionLike | null = null;
  private finalSegments: string[] = [];
  private latestInterim = '';
  private recognitionWarning: string | undefined;

  private isRecording = false;
  private startedAt = 0;
  private callbacks: RecordingCallbacks | null = null;

  public async start(callbacks: RecordingCallbacks): Promise<void> {
    this.callbacks = callbacks;
    this.audioChunks = [];
    this.finalSegments = [];
    this.latestInterim = '';
    this.recognitionWarning = undefined;
    this.isRecording = true;
    this.startedAt = Date.now();

    // 1. 啟動麥克風錄音（Safari & Edge 通用）
    if (navigator.mediaDevices?.getUserMedia) {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      this.setupVolumeMeter(this.mediaStream);

      if (typeof MediaRecorder !== 'undefined') {
        this.mimeType = pickSupportedMimeType();
        try {
          this.mediaRecorder = this.mimeType
            ? new MediaRecorder(this.mediaStream, { mimeType: this.mimeType })
            : new MediaRecorder(this.mediaStream);
        } catch {
          this.mediaRecorder = new MediaRecorder(this.mediaStream);
        }

        this.mediaRecorder.ondataavailable = (evt) => {
          if (evt.data && evt.data.size > 0) {
            this.audioChunks.push(evt.data);
          }
        };
        // 每 500ms 切片一次，確保 Safari 也能穩定寫入緩衝
        this.mediaRecorder.start(500);
      }
    } else {
      throw new Error(
        '目前環境無法存取麥克風，請確認使用 HTTPS 或 localhost，並允許瀏覽器麥克風權限。'
      );
    }

    // 2. 同步啟動瀏覽器即時語音辨識（若支援）
    this.startSpeechRecognition();
  }

  private setupVolumeMeter(stream: MediaStream) {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;

      this.audioCtx = new AudioCtx();
      const source = this.audioCtx.createMediaStreamSource(stream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      source.connect(this.analyser);

      const data = new Uint8Array(this.analyser.frequencyBinCount);
      const tick = () => {
        if (!this.isRecording || !this.analyser) return;
        this.analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / data.length);
        const normalized = Math.min(1, rms * 4.2);
        this.callbacks?.onVolume(normalized);
        this.rafId = window.requestAnimationFrame(tick);
      };
      this.rafId = window.requestAnimationFrame(tick);
    } catch {
      // 音量條失敗不影響錄音主流程
    }
  }

  private startSpeechRecognition() {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      this.recognitionWarning =
        '此瀏覽器未內建即時語音辨識，已正常錄下您的聲音；您可在「AI 設定」加入 Gemini API Key 進行錄音檔 AI 評分。';
      this.callbacks?.onWarning?.(this.recognitionWarning);
      return;
    }

    const createAndRun = () => {
      if (!this.isRecording) return;
      try {
        const rec = new Ctor();
        rec.lang = 'en-US';
        rec.continuous = true;
        rec.interimResults = true;
        rec.maxAlternatives = 1;

        rec.onresult = (event) => {
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            const piece = res[0]?.transcript?.trim() ?? '';
            if (!piece) continue;
            if (res.isFinal) {
              this.finalSegments.push(piece);
            } else {
              interim += (interim ? ' ' : '') + piece;
            }
          }
          this.latestInterim = interim;
          const combined = [...this.finalSegments, interim]
            .filter(Boolean)
            .join(' ');
          this.callbacks?.onInterimTranscript(combined);
        };

        rec.onerror = (event) => {
          if (!this.isRecording) return;
          if (event.error === 'no-speech' || event.error === 'aborted') {
            return;
          }
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            this.recognitionWarning =
              '瀏覽器未允許語音辨識服務，但您的聲音已完整錄製。建議開啟權限或使用 Gemini AI 深度分析錄音檔。';
            this.callbacks?.onWarning?.(this.recognitionWarning);
          } else if (event.error === 'network') {
            this.recognitionWarning =
              '瀏覽器語音辨識需要網路連線，目前仍持續為您錄音。';
            this.callbacks?.onWarning?.(this.recognitionWarning);
          }
        };

        rec.onend = () => {
          // Safari / Edge 靜音幾秒會自動結束 session，錄音期間自動無縫重啟
          if (this.isRecording) {
            if (this.latestInterim.trim()) {
              this.finalSegments.push(this.latestInterim.trim());
              this.latestInterim = '';
            }
            window.setTimeout(() => {
              if (this.isRecording) {
                createAndRun();
              }
            }, 180);
          }
        };

        this.recognition = rec;
        rec.start();
      } catch {
        this.recognitionWarning =
          '即時語音辨識啟動受限（部分行動版 Safari 會在同時錄音時限制內建辨識），您的錄音檔仍完整保存，可用 Gemini AI 直接評分！';
        this.callbacks?.onWarning?.(this.recognitionWarning);
      }
    };

    createAndRun();
  }

  public async stop(): Promise<RecordingResult> {
    if (!this.isRecording) {
      return {
        transcript: '',
        durationSec: 0,
      };
    }

    this.isRecording = false;
    const durationSec = Math.max(1, Math.round((Date.now() - this.startedAt) / 1000));

    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.callbacks?.onVolume(0);

    // 停止語音辨識並等待最後一段結果 flush
    if (this.recognition) {
      try {
        this.recognition.onend = null;
        this.recognition.stop();
      } catch {
        // 忽略
      }
    }

    // 停止 MediaRecorder 並組裝音訊 Blob
    const audioBlob = await new Promise<Blob | undefined>((resolve) => {
      if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
        if (this.audioChunks.length > 0) {
          resolve(
            new Blob(this.audioChunks, {
              type: this.mimeType || this.audioChunks[0]?.type || 'audio/webm',
            })
          );
        } else {
          resolve(undefined);
        }
        return;
      }

      const recorder = this.mediaRecorder;
      const done = () => {
        const finalMime =
          recorder.mimeType ||
          this.mimeType ||
          this.audioChunks[0]?.type ||
          'audio/webm';
        const blob =
          this.audioChunks.length > 0
            ? new Blob(this.audioChunks, { type: finalMime })
            : undefined;
        resolve(blob);
      };

      recorder.onstop = done;
      try {
        recorder.stop();
      } catch {
        done();
      }
    });

    // 釋放麥克風與 AudioContext
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }

    // 等候 250ms 讓最後一個 SpeechRecognition onresult 回填
    await new Promise((r) => window.setTimeout(r, 250));

    const transcript = [...this.finalSegments, this.latestInterim]
      .map((s) => s.trim())
      .filter(Boolean)
      .join(' ');

    this.recognition = null;
    this.mediaRecorder = null;

    return {
      audioBlob,
      audioMimeType: audioBlob?.type || this.mimeType || undefined,
      transcript,
      durationSec,
      recognitionWarning: this.recognitionWarning,
    };
  }
}
