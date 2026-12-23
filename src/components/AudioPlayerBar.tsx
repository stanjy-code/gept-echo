import React from 'react';
import {
  Minus,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Repeat2,
  SkipBack,
  SkipForward,
  Timer,
  Volume2,
  AlertCircle,
} from 'lucide-react';
import {
  PlaybackSpeed,
  SPEED_MAX,
  SPEED_MIN,
  SPEED_STEP,
  clampSpeed,
  formatSpeed,
} from '../types';
import { LoopMode, NEURAL_VOICE_URI, VoiceOption } from '../services/ttsService';

interface AudioPlayerBarProps {
  isPlaying: boolean;
  isShadowingPause: boolean;
  currentSentenceIdx: number;
  currentParagraphIdx: number;
  totalSentences: number;
  speed: PlaybackSpeed;
  loopMode: LoopMode;
  shadowingPauseMode: boolean;
  hasNeuralAudio: boolean;
  neuralVoiceLabel?: string;
  voices: VoiceOption[];
  selectedVoiceUri: string;
  ttsError: string | null;
  onTogglePlay: () => void;
  onPrevSentence: () => void;
  onNextSentence: () => void;
  onChangeSpeed: (speed: PlaybackSpeed) => void;
  onToggleLoopMode: (mode: Exclude<LoopMode, 'none'>) => void;
  onToggleShadowingPause: () => void;
  onChangeVoice: (uri: string) => void;
}

export const AudioPlayerBar: React.FC<AudioPlayerBarProps> = ({
  isPlaying,
  isShadowingPause,
  currentSentenceIdx,
  currentParagraphIdx,
  totalSentences,
  speed,
  loopMode,
  shadowingPauseMode,
  hasNeuralAudio,
  neuralVoiceLabel,
  voices,
  selectedVoiceUri,
  ttsError,
  onTogglePlay,
  onPrevSentence,
  onNextSentence,
  onChangeSpeed,
  onToggleLoopMode,
  onToggleShadowingPause,
  onChangeVoice,
}) => {
  const progressPct =
    totalSentences > 0
      ? Math.round(((currentSentenceIdx + 1) / totalSentences) * 100)
      : 0;

  const effectiveVoiceValue =
    selectedVoiceUri || (hasNeuralAudio ? NEURAL_VOICE_URI : voices[0]?.voiceURI || '');

  const speedPct = Math.round(
    ((speed - SPEED_MIN) / (SPEED_MAX - SPEED_MIN)) * 100
  );

  return (
    <section className="card player-card" aria-label="文章朗讀與跟唸播放器">
      <div className="player-main-row">
        {/* 播放控制按鈕 */}
        <div className="player-transport">
          <button
            type="button"
            className="icon-btn"
            onClick={onPrevSentence}
            disabled={currentSentenceIdx <= 0}
            title="上一句"
            aria-label="上一句"
          >
            <SkipBack size={18} />
          </button>

          <button
            type="button"
            className={`play-primary-btn ${isPlaying ? 'is-playing' : ''}`}
            onClick={onTogglePlay}
            aria-label={isPlaying ? '停止朗讀' : '播放文章朗讀'}
          >
            {isPlaying ? <Pause size={20} /> : <Play size={20} />}
            <span>{isPlaying ? '暫停朗讀' : '播放朗讀'}</span>
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={onNextSentence}
            disabled={currentSentenceIdx >= totalSentences - 1}
            title="下一句"
            aria-label="下一句"
          >
            <SkipForward size={18} />
          </button>
        </div>

        {/* 播放速度拉桿（0.6x ~ 1.0x，每 0.05x 一階） */}
        <div className="speed-slider-control" role="group" aria-label="播放速度">
          <div className="speed-slider-header">
            <span className="control-label">語速</span>
            <button
              type="button"
              className="speed-value-badge"
              onClick={() => onChangeSpeed(1.0)}
              title="點擊重設為 1.0x 正常語速"
            >
              {formatSpeed(speed)}
            </button>
          </div>
          <div className="speed-slider-row">
            <button
              type="button"
              className="speed-step-btn"
              disabled={speed <= SPEED_MIN}
              onClick={() => onChangeSpeed(clampSpeed(speed - SPEED_STEP))}
              aria-label="放慢 0.05 倍速"
              title="放慢 0.05x"
            >
              <Minus size={13} />
            </button>
            <div className="speed-range-wrap">
              <input
                type="range"
                className="speed-range"
                aria-label="播放語速滑桿"
                min={SPEED_MIN}
                max={SPEED_MAX}
                step={SPEED_STEP}
                value={speed}
                style={{ '--range-pct': `${speedPct}%` } as React.CSSProperties}
                onChange={(e) => onChangeSpeed(clampSpeed(Number(e.target.value)))}
              />
              <div className="speed-ticks" aria-hidden="true">
                <span>0.6x</span>
                <span>0.8x</span>
                <span>1.0x</span>
              </div>
            </div>
            <button
              type="button"
              className="speed-step-btn"
              disabled={speed >= SPEED_MAX}
              onClick={() => onChangeSpeed(clampSpeed(speed + SPEED_STEP))}
              aria-label="加快 0.05 倍速"
              title="加快 0.05x"
            >
              <Plus size={13} />
            </button>
          </div>
        </div>

        {/* 跟唸模式開關 */}
        <div className="shadowing-toggles">
          <button
            type="button"
            className={`toggle-pill ${loopMode === 'all' ? 'is-active' : ''}`}
            onClick={() => onToggleLoopMode('all')}
            title="整篇文章播完後自動從第一句重新循環播放"
          >
            <Repeat size={15} />
            <span>全部循環</span>
          </button>

          <button
            type="button"
            className={`toggle-pill ${loopMode === 'paragraph' ? 'is-active' : ''}`}
            onClick={() => onToggleLoopMode('paragraph')}
            title="重複循環播放目前所在的整段（點文章左側 P1～P4 可快速切換段落）"
          >
            <Repeat2 size={15} />
            <span>單段循環</span>
          </button>

          <button
            type="button"
            className={`toggle-pill ${loopMode === 'sentence' ? 'is-active' : ''}`}
            onClick={() => onToggleLoopMode('sentence')}
            title="重複朗讀目前這一句，適合反覆跟唸難句"
          >
            <Repeat1 size={15} />
            <span>單句循環</span>
          </button>

          <button
            type="button"
            className={`toggle-pill ${shadowingPauseMode ? 'is-active' : ''}`}
            onClick={onToggleShadowingPause}
            title="每播完一句自動停頓數秒，留時間給你開口跟唸"
          >
            <Timer size={15} />
            <span>跟讀停頓</span>
          </button>
        </div>
      </div>

      {/* 進度條與語音人聲選擇 */}
      <div className="player-sub-row">
        <div className="sentence-progress-wrap">
          <div className="sentence-progress-meta">
            <span>
              朗讀進度：第 <strong>P{currentParagraphIdx + 1}</strong> 段 · 第{' '}
              <strong>{Math.min(currentSentenceIdx + 1, totalSentences)}</strong> /{' '}
              {totalSentences} 句
              {loopMode === 'paragraph' && (
                <span className="loop-status-tag">單段循環 P{currentParagraphIdx + 1}</span>
              )}
            </span>
            {isShadowingPause && (
              <span className="shadowing-live-pill">輪到你開口跟唸...</span>
            )}
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {(hasNeuralAudio || voices.length > 0) && (
          <div className="voice-picker">
            <Volume2 size={14} className="muted-icon" />
            <select
              aria-label="選擇英語發音人聲"
              value={effectiveVoiceValue}
              onChange={(e) => onChangeVoice(e.target.value)}
            >
              {hasNeuralAudio && (
                <option value={NEURAL_VOICE_URI}>
                  ★ {neuralVoiceLabel || 'Aria Neural (真人自然音檔・推薦)'}
                </option>
              )}
              {voices.slice(0, 18).map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  系統語音：{v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {ttsError && (
        <div className="inline-alert inline-alert-warn">
          <AlertCircle size={15} />
          <span>{ttsError}</span>
        </div>
      )}
    </section>
  );
};
