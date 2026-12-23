import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  FilePlus2,
  RefreshCw,
  Trash2,
  Volume2,
  Sparkles,
} from 'lucide-react';
import {
  Article,
  FONT_SIZE_OPTIONS,
  FontSizeStep,
  PlaybackSpeed,
  formatSpeed,
  getLevelMeta,
} from '../types';
import { getWordCount } from '../data/articles';
import { ARTICLE_AUDIO_MANIFEST } from '../data/audioManifest';
import { normalizeLookupText } from '../services/dictionaryService';

interface ArticleReaderProps {
  article: Article;
  levelArticles: Article[];
  activeSentenceFlatIdx: number | null;
  isPlaying: boolean;
  isShadowingPause: boolean;
  speed: PlaybackSpeed;
  savedWordSet: Set<string>;
  showZhHints: boolean;
  fontSizeStep: FontSizeStep;
  onChangeFontSizeStep: (step: FontSizeStep) => void;
  onSelectArticle: (articleId: string) => void;
  onNextArticle: () => void;
  onOpenGenerateModal: () => void;
  onOpenCustomModal: () => void;
  onDeleteCustomArticle?: (articleId: string) => void;
  onPlayFromSentence: (flatIdx: number) => void;
  onLookupWord: (word: string, contextSentence: string) => void;
}

interface FloatingLookup {
  text: string;
  contextSentence: string;
  x: number;
  y: number;
}

export const ArticleReader: React.FC<ArticleReaderProps> = ({
  article,
  levelArticles,
  activeSentenceFlatIdx,
  isPlaying,
  isShadowingPause,
  speed,
  savedWordSet,
  showZhHints,
  fontSizeStep,
  onChangeFontSizeStep,
  onSelectArticle,
  onNextArticle,
  onOpenGenerateModal,
  onOpenCustomModal,
  onDeleteCustomArticle,
  onPlayFromSentence,
  onLookupWord,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sentenceRefs = useRef<Record<number, HTMLSpanElement | null>>({});
  const [floatingLookup, setFloatingLookup] = useState<FloatingLookup | null>(null);

  const levelMeta = getLevelMeta(article.level);
  const wordCount = useMemo(() => getWordCount(article), [article]);
  const baseDurationSec =
    ARTICLE_AUDIO_MANIFEST[article.id]?.totalSec ?? article.estimatedSeconds;
  const adjustedSeconds = Math.round(baseDurationSec / speed);
  const formattedDuration = `${Math.floor(adjustedSeconds / 60)}:${String(
    adjustedSeconds % 60
  ).padStart(2, '0')}`;

  // 播放中自動平滑捲動至目前朗讀句
  useEffect(() => {
    if (activeSentenceFlatIdx === null || !isPlaying) return;
    const el = sentenceRefs.current[activeSentenceFlatIdx];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [activeSentenceFlatIdx, isPlaying]);

  // 點擊文章外區域時關閉浮動查字典提示
  useEffect(() => {
    const handleDocClick = (e: MouseEvent) => {
      if (
        floatingLookup &&
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setFloatingLookup(null);
      }
    };
    document.addEventListener('mousedown', handleDocClick);
    return () => document.removeEventListener('mousedown', handleDocClick);
  }, [floatingLookup]);

  // 滑鼠反白選字呼叫字典
  const handleMouseUp = () => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
      setFloatingLookup(null);
      return;
    }

    const raw = selection.toString().trim();
    const cleaned = normalizeLookupText(raw);
    // 限制 1～5 個單字以內，避免整段反白誤觸字典
    const wordParts = cleaned.split(/\s+/).filter(Boolean);
    if (!cleaned || wordParts.length === 0 || wordParts.length > 5) {
      setFloatingLookup(null);
      return;
    }

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    const containerRect = containerRef.current?.getBoundingClientRect();
    if (!containerRect || rect.width === 0) return;

    // 找出所在句子作為例句脈絡
    let node: Node | null = range.startContainer;
    let contextSentence = raw;
    while (node && node !== containerRef.current) {
      if (node instanceof HTMLElement && node.dataset.sentence) {
        contextSentence = node.dataset.sentence;
        break;
      }
      node = node.parentNode;
    }

    setFloatingLookup({
      text: raw,
      contextSentence,
      x: Math.max(
        70,
        Math.min(containerRect.width - 70, rect.left - containerRect.left + rect.width / 2)
      ),
      y: Math.max(8, rect.top - containerRect.top - 44),
    });
  };

  let flatCounter = -1;
  const fontScale = FONT_SIZE_OPTIONS[fontSizeStep]?.scale ?? 1.0;
  const fontLabel = FONT_SIZE_OPTIONS[fontSizeStep]?.label ?? '標準';

  const stepFont = (delta: -1 | 1) => {
    const next = Math.max(-2, Math.min(2, fontSizeStep + delta)) as FontSizeStep;
    onChangeFontSizeStep(next);
  };

  return (
    <section
      className="card article-card"
      ref={containerRef}
      style={{ '--article-font-scale': fontScale } as React.CSSProperties}
    >
      {/* 文章頂部工具列 */}
      <div className="article-topbar">
        <div className="article-meta-pills">
          <span
            className="level-pill"
            style={{
              backgroundColor: levelMeta.badgeBg,
              color: levelMeta.badgeText,
            }}
          >
            全民英檢 {levelMeta.labelZh} · {levelMeta.cefr}
          </span>
          <span className="meta-chip">{article.category}</span>
          <span className="meta-chip">
            約 {wordCount} 字 · 預估 {formattedDuration}（{formatSpeed(speed)}）
          </span>
        </div>

        <div className="article-actions">
          <div className="font-size-control" role="group" aria-label="文章字體大小">
            <button
              type="button"
              className="font-size-btn"
              disabled={fontSizeStep <= -2}
              onClick={() => stepFont(-1)}
              title="縮小字體"
              aria-label="縮小文章字體"
            >
              A-
            </button>
            <button
              type="button"
              className="font-size-label"
              onClick={() => onChangeFontSizeStep(0)}
              title="點擊重設為標準字體大小"
            >
              {fontLabel}
            </button>
            <button
              type="button"
              className="font-size-btn"
              disabled={fontSizeStep >= 2}
              onClick={() => stepFont(1)}
              title="放大字體"
              aria-label="放大文章字體"
            >
              A+
            </button>
          </div>

          <div className="select-wrap">
            <select
              aria-label="選擇文章"
              className="article-select"
              value={article.id}
              onChange={(e) => onSelectArticle(e.target.value)}
            >
              {levelArticles.map((a, idx) => (
                <option key={a.id} value={a.id}>
                  {a.isAiGenerated ? '✨ ' : a.isCustom ? '★ ' : `${idx + 1}. `}
                  {a.titleZh}
                </option>
              ))}
            </select>
            <ChevronDown size={15} className="select-icon" />
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onNextArticle}
            title="切換同程度下一篇文章"
          >
            <RefreshCw size={15} />
            <span>換一篇</span>
          </button>

          <button
            type="button"
            className="btn btn-ai btn-sm"
            onClick={onOpenGenerateModal}
            title="使用 Gemini AI 即時產生全新主題文章"
          >
            <Sparkles size={15} />
            <span>AI 生成新文章</span>
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onOpenCustomModal}
            title="貼上自己的英文文章練習"
          >
            <FilePlus2 size={15} />
            <span className="hide-xs">自訂文章</span>
          </button>

          {article.isCustom && onDeleteCustomArticle && (
            <button
              type="button"
              className="icon-btn icon-btn-danger"
              onClick={() => onDeleteCustomArticle(article.id)}
              title="刪除此自訂／AI 生成文章"
              aria-label="刪除此文章"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </div>

      {/* 標題區 */}
      <header className="article-header">
        <h1 className="article-title">{article.title}</h1>
        {showZhHints && <p className="article-subtitle">{article.titleZh}</p>}
        <p className="article-tip">
          <BookOpen size={14} />
          <span>
            操作提示：<strong>點擊單字</strong>或<strong>滑鼠反白選取</strong>即可查字典並存至生字表；點擊每句左側{' '}
            <Volume2 size={13} className="inline-icon" /> 可從該句開始跟唸。
          </span>
        </p>
      </header>

      {/* 浮動查字典按鈕（滑鼠反白選字時顯示） */}
      {floatingLookup && (
        <button
          type="button"
          className="floating-lookup-btn"
          style={{ left: `${floatingLookup.x}px`, top: `${floatingLookup.y}px` }}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            onLookupWord(floatingLookup.text, floatingLookup.contextSentence);
            setFloatingLookup(null);
            window.getSelection()?.removeAllRanges();
          }}
        >
          <Sparkles size={14} />
          <span>查字典「{floatingLookup.text.slice(0, 24)}」</span>
        </button>
      )}

      {/* 文章內文（分段、分句、逐字互動） */}
      <div className="article-body" onMouseUp={handleMouseUp}>
        {article.paragraphs.map((sentences, pIdx) => {
          const paraStartIdx = flatCounter + 1;
          const paraEndIdx = paraStartIdx + sentences.length - 1;
          const isParaActive =
            activeSentenceFlatIdx !== null &&
            activeSentenceFlatIdx >= paraStartIdx &&
            activeSentenceFlatIdx <= paraEndIdx;

          return (
          <div key={pIdx} className="article-paragraph">
            <button
              type="button"
              className={`paragraph-badge ${isParaActive ? 'is-active' : ''}`}
              onClick={() => onPlayFromSentence(paraStartIdx)}
              title={`從第 ${pIdx + 1} 段開始播放（搭配「單段循環」可反覆聽整段）`}
            >
              P{pIdx + 1}
            </button>
            <p className="paragraph-text">
              {sentences.map((sentence, sIdx) => {
                flatCounter += 1;
                const thisFlatIdx = flatCounter;
                const isActive = activeSentenceFlatIdx === thisFlatIdx;
                const tokens = sentence.split(/(\s+)/);

                return (
                  <span
                    key={`${pIdx}-${sIdx}`}
                    ref={(el) => {
                      sentenceRefs.current[thisFlatIdx] = el;
                    }}
                    data-sentence={sentence}
                    className={`sentence-span ${isActive ? 'is-active' : ''} ${
                      isActive && isShadowingPause ? 'is-shadowing-pause' : ''
                    }`}
                  >
                    <button
                      type="button"
                      className="sentence-play-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlayFromSentence(thisFlatIdx);
                      }}
                      title="從這一句開始播放跟唸"
                      aria-label={`從第 ${thisFlatIdx + 1} 句開始播放`}
                    >
                      <Volume2 size={13} />
                    </button>
                    {tokens.map((token, tIdx) => {
                      if (/^\s+$/.test(token)) {
                        return <React.Fragment key={tIdx}>{token}</React.Fragment>;
                      }
                      const clean = normalizeLookupText(token);
                      if (!clean || !/[a-z]/i.test(clean)) {
                        return <React.Fragment key={tIdx}>{token}</React.Fragment>;
                      }
                      const isSaved = savedWordSet.has(clean);
                      const isGlossary = Boolean(article.glossary[clean]);

                      return (
                        <span
                          key={tIdx}
                          role="button"
                          tabIndex={0}
                          className={`word-token ${isSaved ? 'is-saved' : ''} ${
                            isGlossary ? 'is-glossary' : ''
                          }`}
                          onClick={(e) => {
                            // 若使用者剛完成拖曳反白，優先走反白查字典而非單字點擊
                            const sel = window.getSelection();
                            if (sel && !sel.isCollapsed && sel.toString().trim().length > 0) {
                              return;
                            }
                            e.stopPropagation();
                            setFloatingLookup(null);
                            onLookupWord(token, sentence);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onLookupWord(token, sentence);
                            }
                          }}
                        >
                          {token}
                        </span>
                      );
                    })}{' '}
                  </span>
                );
              })}
            </p>
          </div>
          );
        })}
      </div>
    </section>
  );
};
