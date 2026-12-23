import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Loader2,
  Mic,
  Play,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  Wand2,
} from 'lucide-react';
import {
  AppSettings,
  Article,
  FONT_SIZE_OPTIONS,
  SpeakingAttempt,
  WordEvaluation,
} from '../types';
import {
  SpeakingRecorderSession,
  getRecorderCapabilities,
} from '../services/recorderService';
import { buildAttemptObject } from '../services/scoringService';
import {
  loadAudioBlob,
  saveAttemptWithAudio,
  updateAttempt,
} from '../services/dbService';
import { gradeAudioWithGemini } from '../services/geminiService';
import { speakPronunciation } from '../services/ttsService';

interface SpeakingStudioProps {
  article: Article;
  attempts: SpeakingAttempt[];
  settings: AppSettings;
  onAttemptAdded: (attempt: SpeakingAttempt) => void;
  onAttemptUpdated: (attempt: SpeakingAttempt) => void;
  onAttemptDeleted: (attemptId: string) => void;
  onLookupWord: (word: string, contextSentence: string) => void;
  onOpenSettings: () => void;
  onStopTts: () => void;
}

function getScoreTone(score: number): 'high' | 'mid' | 'low' {
  if (score >= 82) return 'high';
  if (score >= 60) return 'mid';
  return 'low';
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const SpeakingStudio: React.FC<SpeakingStudioProps> = ({
  article,
  attempts,
  settings,
  onAttemptAdded,
  onAttemptUpdated,
  onAttemptDeleted,
  onLookupWord,
  onOpenSettings,
  onStopTts,
}) => {
  const [scopeType, setScopeType] = useState<'full' | 'paragraph'>('full');
  const [selectedParagraphIdx, setSelectedParagraphIdx] = useState<number>(0);

  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [volumeLevel, setVolumeLevel] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [recorderWarning, setRecorderWarning] = useState<string | null>(null);
  const [recorderError, setRecorderError] = useState<string | null>(null);

  const [expandedAttemptId, setExpandedAttemptId] = useState<string | null>(
    null
  );
  const [selectedWordEval, setSelectedWordEval] = useState<{
    attemptId: string;
    evalItem: WordEvaluation;
  } | null>(null);

  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({});
  const [geminiLoadingId, setGeminiLoadingId] = useState<string | null>(null);
  const [geminiError, setGeminiError] = useState<string | null>(null);

  const sessionRef = useRef<SpeakingRecorderSession | null>(null);
  const timerRef = useRef<number | null>(null);

  const capabilities = useMemo(() => getRecorderCapabilities(), []);

  // 切換文章時重設段落索引並展開最新一筆紀錄
  useEffect(() => {
    setSelectedParagraphIdx(0);
    setSelectedWordEval(null);
    setGeminiError(null);
  }, [article.id]);

  useEffect(() => {
    if (attempts.length > 0 && !expandedAttemptId) {
      setExpandedAttemptId(attempts[0].id);
    }
  }, [attempts, expandedAttemptId]);

  // 元件卸載時釋放 ObjectURL 與錄音
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
      if (sessionRef.current) {
        sessionRef.current.stop().catch(() => {});
      }
      Object.values(audioUrls).forEach((url) => URL.revokeObjectURL(url));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const targetParagraphs = useMemo(() => {
    if (scopeType === 'paragraph') {
      const p = article.paragraphs[selectedParagraphIdx] ?? article.paragraphs[0];
      return p ? [p] : [];
    }
    return article.paragraphs;
  }, [article.paragraphs, scopeType, selectedParagraphIdx]);

  const handleStartRecording = async () => {
    onStopTts();
    setRecorderError(null);
    setRecorderWarning(null);
    setGeminiError(null);
    setLiveTranscript('');
    setRecordingSec(0);
    setVolumeLevel(0);

    try {
      const session = new SpeakingRecorderSession();
      sessionRef.current = session;
      await session.start({
        onVolume: (lvl) => setVolumeLevel(lvl),
        onInterimTranscript: (txt) => setLiveTranscript(txt),
        onWarning: (msg) => setRecorderWarning(msg),
      });

      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setRecordingSec((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      sessionRef.current = null;
      const msg =
        err instanceof Error
          ? err.message
          : '無法啟動麥克風，請確認瀏覽器權限已允許。';
      setRecorderError(msg);
    }
  };

  const handleStopRecording = async () => {
    if (!sessionRef.current || !isRecording) return;

    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    setIsRecording(false);
    setIsProcessing(true);

    try {
      const result = await sessionRef.current.stop();
      sessionRef.current = null;

      let attempt = buildAttemptObject({
        articleId: article.id,
        articleTitle: article.title,
        level: article.level,
        scopeType,
        paragraphIndex:
          scopeType === 'paragraph' ? selectedParagraphIdx : undefined,
        paragraphs: targetParagraphs,
        transcript: result.transcript,
        durationSec: result.durationSec,
        hasAudio: Boolean(result.audioBlob),
        audioMimeType: result.audioMimeType,
      });

      // 先存進 IndexedDB（立即保留，永不遺失）
      await saveAttemptWithAudio(attempt, result.audioBlob);

      if (result.audioBlob) {
        const url = URL.createObjectURL(result.audioBlob);
        setAudioUrls((prev) => ({ ...prev, [attempt.id]: url }));
      }

      onAttemptAdded(attempt);
      setExpandedAttemptId(attempt.id);
      setSelectedWordEval(null);

      // 若使用者開啟了「錄完自動用 Gemini AI 深度評分」且已設定 Key
      if (
        settings.autoUseGemini &&
        settings.geminiApiKey.trim() &&
        result.audioBlob
      ) {
        setGeminiLoadingId(attempt.id);
        try {
          attempt = await gradeAudioWithGemini({
            apiKey: settings.geminiApiKey,
            model: settings.geminiModel,
            audioBlob: result.audioBlob,
            paragraphs: targetParagraphs,
            paragraphOffset:
              scopeType === 'paragraph' ? selectedParagraphIdx : 0,
            durationSec: result.durationSec,
            level: article.level,
            existingAttempt: attempt,
          });
          await updateAttempt(attempt);
          onAttemptUpdated(attempt);
        } catch (gemErr) {
          setGeminiError(
            gemErr instanceof Error
              ? gemErr.message
              : 'Gemini AI 分析失敗，已先保留內建語音評分結果。'
          );
        } finally {
          setGeminiLoadingId(null);
        }
      }
    } catch (err) {
      setRecorderError(
        err instanceof Error ? err.message : '處理錄音與評分時發生錯誤。'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const ensureAudioLoaded = async (attemptId: string) => {
    if (audioUrls[attemptId]) return;
    const blob = await loadAudioBlob(attemptId);
    if (blob) {
      const url = URL.createObjectURL(blob);
      setAudioUrls((prev) => ({ ...prev, [attemptId]: url }));
    }
  };

  const handleToggleExpand = (attempt: SpeakingAttempt) => {
    if (expandedAttemptId === attempt.id) {
      setExpandedAttemptId(null);
      return;
    }
    setExpandedAttemptId(attempt.id);
    setSelectedWordEval(null);
    if (attempt.hasAudio) {
      ensureAudioLoaded(attempt.id).catch(() => {});
    }
  };

  // 自動載入目前展開項目的錄音檔
  useEffect(() => {
    if (!expandedAttemptId) return;
    const found = attempts.find((a) => a.id === expandedAttemptId);
    if (found?.hasAudio && !audioUrls[found.id]) {
      ensureAudioLoaded(found.id).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expandedAttemptId, attempts]);

  const handleRunGeminiOnAttempt = async (attempt: SpeakingAttempt) => {
    if (!settings.geminiApiKey.trim()) {
      onOpenSettings();
      return;
    }
    setGeminiError(null);
    setGeminiLoadingId(attempt.id);

    try {
      const blob = await loadAudioBlob(attempt.id);
      if (!blob) {
        throw new Error('找不到此筆紀錄的錄音音檔，無法進行雲端音訊分析。');
      }
      const scopeParagraphs =
        attempt.scopeType === 'paragraph' &&
        attempt.paragraphIndex !== undefined
          ? [article.paragraphs[attempt.paragraphIndex] ?? article.paragraphs[0]]
          : article.paragraphs;

      const updated = await gradeAudioWithGemini({
        apiKey: settings.geminiApiKey,
        model: settings.geminiModel,
        audioBlob: blob,
        paragraphs: scopeParagraphs,
        paragraphOffset:
          attempt.scopeType === 'paragraph' ? attempt.paragraphIndex ?? 0 : 0,
        durationSec: attempt.durationSec,
        level: attempt.level,
        existingAttempt: attempt,
      });
      await updateAttempt(updated);
      onAttemptUpdated(updated);
    } catch (err) {
      setGeminiError(
        err instanceof Error ? err.message : 'Gemini AI 音訊評分失敗。'
      );
    } finally {
      setGeminiLoadingId(null);
    }
  };

  const chronologicalForChart = useMemo(
    () => [...attempts].reverse().slice(-12),
    [attempts]
  );

  const fontScale = FONT_SIZE_OPTIONS[settings.fontSizeStep]?.scale ?? 1.0;

  return (
    <section
      className="card speaking-card"
      aria-label="跟讀錄音與 AI 口說評分"
      style={{ '--article-font-scale': fontScale } as React.CSSProperties}
    >
      <div className="speaking-header">
        <div>
          <h2 className="section-title">
            <Mic size={19} className="accent-icon" />
            <span>跟讀錄音與 AI 品質評分</span>
          </h2>
          <p className="section-subtitle">
            支援無限次數錄音，系統自動保留每次音檔與評分紀錄，並以顏色標記發音偏差與漏唸單字。
          </p>
        </div>

        <span className="attempt-count-badge">
          本篇紀錄：{attempts.length} 次（無限次練習）
        </span>
      </div>

      {/* 練習範圍選擇：整篇或單段 */}
      <div className="scope-selector">
        <span className="control-label">錄音範圍</span>
        <div className="scope-pills">
          <button
            type="button"
            className={`scope-pill ${scopeType === 'full' ? 'is-active' : ''}`}
            disabled={isRecording}
            onClick={() => setScopeType('full')}
          >
            整篇文章
          </button>
          {article.paragraphs.map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={`scope-pill ${
                scopeType === 'paragraph' && selectedParagraphIdx === idx
                  ? 'is-active'
                  : ''
              }`}
              disabled={isRecording}
              onClick={() => {
                setScopeType('paragraph');
                setSelectedParagraphIdx(idx);
              }}
            >
              第 {idx + 1} 段
            </button>
          ))}
        </div>
      </div>

      {/* 錄音操作主區 */}
      <div className={`recorder-box ${isRecording ? 'is-live' : ''}`}>
        <div className="recorder-main">
          {!isRecording ? (
            <button
              type="button"
              className="record-btn"
              onClick={handleStartRecording}
              disabled={isProcessing}
            >
              {isProcessing ? (
                <>
                  <Loader2 size={20} className="spin" />
                  <span>正在進行 AI 評分分析...</span>
                </>
              ) : (
                <>
                  <Mic size={20} />
                  <span>
                    開始跟讀錄音（
                    {scopeType === 'full'
                      ? '整篇'
                      : `第 ${selectedParagraphIdx + 1} 段`}
                    ）
                  </span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              className="record-btn is-stop"
              onClick={handleStopRecording}
            >
              <Square size={18} />
              <span>停止錄音並 AI 評分（{formatDuration(recordingSec)}）</span>
            </button>
          )}

          {/* 即時音量動態波形 */}
          <div className="meter-bars" aria-hidden="true">
            {Array.from({ length: 14 }).map((_, idx) => {
              const threshold = (idx + 1) / 14;
              const active = isRecording && volumeLevel >= threshold * 0.65;
              const h = isRecording
                ? Math.max(
                    18,
                    Math.min(100, Math.round((volumeLevel * 130 + ((idx * 17) % 35)) % 100))
                  )
                : 18;
              return (
                <span
                  key={idx}
                  className={`meter-bar ${active ? 'is-hot' : ''}`}
                  style={{ height: `${h}%` }}
                />
              );
            })}
          </div>
        </div>

        {/* 即時辨識文字預覽 */}
        {isRecording && (
          <div className="live-transcript-box">
            <span className="live-dot" />
            <div className="live-transcript-content">
              <span className="live-label">即時 AI 語音辨識：</span>
              <p>
                {liveTranscript ||
                  '請開始對著麥克風朗讀上方英文文章，辨識內容將即時顯示於此...'}
              </p>
            </div>
          </div>
        )}

        {!capabilities.isSecureContext && (
          <div className="inline-alert inline-alert-warn">
            <AlertTriangle size={15} />
            <span>
              偵測到目前非安全連線（HTTPS / localhost），部分瀏覽器可能會限制麥克風錄音。
            </span>
          </div>
        )}

        {recorderWarning && (
          <div className="inline-alert inline-alert-info">
            <AlertTriangle size={15} />
            <span>{recorderWarning}</span>
          </div>
        )}

        {recorderError && (
          <div className="inline-alert inline-alert-danger">
            <AlertTriangle size={15} />
            <span>{recorderError}</span>
          </div>
        )}

        {geminiError && (
          <div className="inline-alert inline-alert-danger">
            <AlertTriangle size={15} />
            <span>{geminiError}</span>
          </div>
        )}
      </div>

      {/* 多次錄音分數進步曲線 */}
      {chronologicalForChart.length >= 2 && (
        <div className="trend-box">
          <div className="trend-header">
            <span className="trend-title">
              <Award size={15} /> 歷次錄音分數趨勢（最近 {chronologicalForChart.length} 次）
            </span>
            <span className="trend-best">
              最高分：{Math.max(...attempts.map((a) => a.overallScore))} 分
            </span>
          </div>
          <div className="trend-bars">
            {chronologicalForChart.map((att, idx) => {
              const tone = getScoreTone(att.overallScore);
              return (
                <button
                  key={att.id}
                  type="button"
                  className={`trend-col ${
                    expandedAttemptId === att.id ? 'is-selected' : ''
                  }`}
                  onClick={() => handleToggleExpand(att)}
                  title={`第 ${idx + 1} 次：${att.overallScore} 分`}
                >
                  <span className="trend-score">{att.overallScore}</span>
                  <div className="trend-track">
                    <div
                      className={`trend-fill tone-${tone}`}
                      style={{ height: `${Math.max(10, att.overallScore)}%` }}
                    />
                  </div>
                  <span className="trend-idx">#{idx + 1}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 歷次評分結果列表 */}
      <div className="attempts-list">
        {attempts.length === 0 ? (
          <div className="empty-attempts">
            <p>尚無本篇文章的跟讀錄音紀錄。</p>
            <p className="muted-text">
              建議先用上方播放器聽過一遍，接著按下「開始跟讀錄音」測試你的口說品質！
            </p>
          </div>
        ) : (
          attempts.map((attempt, idx) => {
            const attemptNumber = attempts.length - idx;
            const isExpanded = expandedAttemptId === attempt.id;
            const tone = getScoreTone(attempt.overallScore);
            const mispronouncedCount = attempt.wordEvaluations.filter(
              (w) => w.status === 'mispronounced'
            ).length;
            const missedCount = attempt.wordEvaluations.filter(
              (w) => w.status === 'missed'
            ).length;
            const audioUrl = audioUrls[attempt.id];

            return (
              <article
                key={attempt.id}
                className={`attempt-card ${isExpanded ? 'is-expanded' : ''}`}
              >
                <div
                  className="attempt-summary"
                  role="button"
                  tabIndex={0}
                  onClick={() => handleToggleExpand(attempt)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleToggleExpand(attempt);
                    }
                  }}
                >
                  <div className="attempt-left">
                    <div className={`score-badge tone-${tone}`}>
                      <span className="score-num">{attempt.overallScore}</span>
                      <span className="score-unit">分</span>
                    </div>

                    <div className="attempt-meta">
                      <div className="attempt-title-row">
                        <strong>第 {attemptNumber} 次練習</strong>
                        <span className="mini-pill">
                          {attempt.scopeType === 'full'
                            ? '整篇'
                            : `第 ${(attempt.paragraphIndex ?? 0) + 1} 段`}
                        </span>
                        <span
                          className={`mini-pill ${
                            attempt.engine === 'gemini-ai' ? 'pill-gemini' : ''
                          }`}
                        >
                          {attempt.engine === 'gemini-ai'
                            ? '✦ Gemini AI 深度評測'
                            : '內建 AI 辨識'}
                        </span>
                      </div>
                      <p className="attempt-submeta">
                        {new Date(attempt.createdAt).toLocaleString('zh-TW', {
                          month: '2-digit',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        · 時長 {formatDuration(attempt.durationSec)} · 語速{' '}
                        {attempt.wpm} 字/分 · 問題字：
                        <span className="text-amber">
                          偏差 {mispronouncedCount}
                        </span>{' '}
                        / <span className="text-rose">漏唸 {missedCount}</span>
                      </p>
                    </div>
                  </div>

                  <div className="attempt-right-icons">
                    <button
                      type="button"
                      className="icon-btn icon-btn-danger"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAttemptDeleted(attempt.id);
                      }}
                      title="刪除此筆錄音紀錄"
                      aria-label="刪除此筆錄音紀錄"
                    >
                      <Trash2 size={15} />
                    </button>
                    {isExpanded ? (
                      <ChevronUp size={18} />
                    ) : (
                      <ChevronDown size={18} />
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="attempt-detail">
                    {/* 四大指標分數列 */}
                    <div className="subscores-grid">
                      <div className="subscore-item">
                        <span>發音準確度</span>
                        <strong>{attempt.accuracyScore}</strong>
                      </div>
                      <div className="subscore-item">
                        <span>朗讀完整度</span>
                        <strong>{attempt.completenessScore}</strong>
                      </div>
                      <div className="subscore-item">
                        <span>流暢度與語速</span>
                        <strong>{attempt.fluencyScore}</strong>
                      </div>
                      {attempt.intonationScore !== undefined && (
                        <div className="subscore-item">
                          <span>語調自然度</span>
                          <strong>{attempt.intonationScore}</strong>
                        </div>
                      )}
                    </div>

                    {/* 音檔回放與 Gemini AI 進階分析按鈕 */}
                    <div className="playback-row">
                      {attempt.hasAudio && audioUrl ? (
                        <div className="audio-replay-wrap">
                          <Play size={14} className="muted-icon" />
                          <audio
                            controls
                            preload="metadata"
                            src={audioUrl}
                            className="native-audio"
                          />
                        </div>
                      ) : attempt.hasAudio ? (
                        <span className="muted-text">正在載入錄音檔...</span>
                      ) : (
                        <span className="muted-text">（無保留音檔）</span>
                      )}

                      {attempt.hasAudio && (
                        <button
                          type="button"
                          className="btn btn-ai btn-sm"
                          disabled={geminiLoadingId === attempt.id}
                          onClick={() => handleRunGeminiOnAttempt(attempt)}
                          title="將實際錄音檔送至 Gemini AI 進行母音、子音、重音與語調深度診斷"
                        >
                          {geminiLoadingId === attempt.id ? (
                            <>
                              <Loader2 size={15} className="spin" />
                              <span>Gemini 分析中...</span>
                            </>
                          ) : (
                            <>
                              <Wand2 size={15} />
                              <span>
                                {attempt.engine === 'gemini-ai'
                                  ? '重新 Gemini 深度分析'
                                  : '用 Gemini AI 深度分析錄音'}
                              </span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {/* 問題單字 Highlight 對照區 */}
                    <div className="diff-section">
                      <div className="diff-header">
                        <h4>逐字跟讀品質 Highlight（點擊標記字查看詳情與正確發音）</h4>
                        <div className="diff-legend">
                          <span className="legend-item">
                            <i className="dot dot-ok" /> 正確
                          </span>
                          <span className="legend-item">
                            <i className="dot dot-mis" /> 發音偏差
                          </span>
                          <span className="legend-item">
                            <i className="dot dot-miss" /> 漏唸
                          </span>
                          <span className="legend-item">
                            <i className="dot dot-extra" /> 多唸
                          </span>
                        </div>
                      </div>

                      <div className="diff-passage">
                        {attempt.wordEvaluations.map((item, wIdx) => {
                          const isSelected =
                            selectedWordEval?.attemptId === attempt.id &&
                            selectedWordEval.evalItem === item;

                          if (item.status === 'correct') {
                            return (
                              <span key={wIdx} className="diff-word diff-correct">
                                {item.displayWord}{' '}
                              </span>
                            );
                          }

                          return (
                            <button
                              key={wIdx}
                              type="button"
                              className={`diff-word diff-${item.status} ${
                                isSelected ? 'is-selected' : ''
                              }`}
                              onClick={() =>
                                setSelectedWordEval({
                                  attemptId: attempt.id,
                                  evalItem: item,
                                })
                              }
                            >
                              {item.status === 'extra'
                                ? `+${item.displayWord}`
                                : item.displayWord}
                            </button>
                          );
                        })}
                      </div>

                      {/* 點選問題單字後的診斷詳情卡 */}
                      {selectedWordEval?.attemptId === attempt.id && (
                        <div className="word-diagnostic-card">
                          <div className="diag-main">
                            <div className="diag-header-row">
                              <strong className="diag-word">
                                {selectedWordEval.evalItem.displayWord.replace(
                                  /[.,!?;:]/g,
                                  ''
                                )}
                              </strong>
                              <span
                                className={`diag-badge badge-${selectedWordEval.evalItem.status}`}
                              >
                                {selectedWordEval.evalItem.status === 'mispronounced'
                                  ? '發音偏差'
                                  : selectedWordEval.evalItem.status === 'missed'
                                  ? '漏唸 / 未辨識'
                                  : '多唸字詞'}
                              </span>
                              {selectedWordEval.evalItem.spokenWord &&
                                selectedWordEval.evalItem.status ===
                                  'mispronounced' && (
                                  <span className="diag-heard">
                                    AI 辨識為：「
                                    {selectedWordEval.evalItem.spokenWord}」
                                  </span>
                                )}
                            </div>
                            {selectedWordEval.evalItem.note && (
                              <p className="diag-note">
                                {selectedWordEval.evalItem.note}
                              </p>
                            )}
                          </div>

                          {selectedWordEval.evalItem.status !== 'extra' && (
                            <div className="diag-actions">
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() =>
                                  speakPronunciation(
                                    selectedWordEval.evalItem.targetWord ||
                                      selectedWordEval.evalItem.displayWord,
                                    undefined,
                                    settings.preferredVoiceUri,
                                    0.85
                                  )
                                }
                              >
                                <Volume2 size={14} />
                                <span>聽正確發音</span>
                              </button>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() =>
                                  onLookupWord(
                                    selectedWordEval.evalItem.displayWord,
                                    article.paragraphs[
                                      selectedWordEval.evalItem.paragraphIndex
                                    ]?.[
                                      selectedWordEval.evalItem.sentenceIndex
                                    ] ?? ''
                                  )
                                }
                              >
                                <BookOpen size={14} />
                                <span>查字典 / 存生字</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* AI 講評與改進建議 */}
                    <div className="feedback-box">
                      <h4>
                        <Sparkles size={15} /> AI 講評與練習建議
                      </h4>
                      <ul>
                        {attempt.feedbackZh.map((tip, tIdx) => (
                          <li key={tIdx}>{tip}</li>
                        ))}
                      </ul>
                    </div>

                    {/* AI 原始辨識全文（折疊檢視） */}
                    {attempt.transcript && (
                      <details className="transcript-details">
                        <summary>查看 AI 辨識原始英文逐字稿</summary>
                        <p>{attempt.transcript}</p>
                      </details>
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
};
