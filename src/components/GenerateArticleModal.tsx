import React, { useEffect, useState } from 'react';
import { Loader2, Settings2, Sparkles, X } from 'lucide-react';
import { GEPT_LEVELS, GEPT_LEVEL_ORDER, GeptLevel } from '../types';

const SUGGESTED_TOPICS = [
  '隨機主題',
  '職場與溝通',
  '旅遊與文化',
  '科技與 AI 生活',
  '健康與好習慣',
  '理財與消費',
  '環境與永續',
  '台灣在地文化',
  '心理與自我成長',
];

interface GenerateArticleModalProps {
  open: boolean;
  defaultLevel: GeptLevel;
  hasApiKey: boolean;
  isGenerating: boolean;
  error: string | null;
  onGenerate: (level: GeptLevel, topic: string) => void;
  onOpenSettings: () => void;
  onClose: () => void;
}

export const GenerateArticleModal: React.FC<GenerateArticleModalProps> = ({
  open,
  defaultLevel,
  hasApiKey,
  isGenerating,
  error,
  onGenerate,
  onOpenSettings,
  onClose,
}) => {
  const [level, setLevel] = useState<GeptLevel>(defaultLevel);
  const [selectedChip, setSelectedChip] = useState<string>('隨機主題');
  const [customTopic, setCustomTopic] = useState<string>('');

  useEffect(() => {
    if (open) {
      setLevel(defaultLevel);
    }
  }, [open, defaultLevel]);

  if (!open) return null;

  const finalTopic = customTopic.trim() || selectedChip;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasApiKey || isGenerating) return;
    onGenerate(level, finalTopic);
  };

  return (
    <div className="modal-backdrop" onClick={isGenerating ? undefined : onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-label="AI 生成全新英檢文章"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="drawer-title-group">
            <Sparkles size={18} className="accent-icon" />
            <h2>AI 無限生成全新英檢文章</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            disabled={isGenerating}
            onClick={onClose}
            aria-label="關閉"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          {!hasApiKey ? (
            <div className="ai-key-notice">
              <p className="ai-key-notice-title">
                尚未設定 Gemini API Key（免費額度即可無限出題）
              </p>
              <p className="field-hint">
                內建已提供 <strong>30 篇真人語音精選文章（每等級 10 篇）</strong>
                可直接免費使用；若想讓 AI 隨時為你產生全新主題文章與深度口說診斷，只要前往「AI 設定」貼上免費的 Google Gemini API Key 即可啟用！
              </p>
              <button
                type="button"
                className="btn btn-ai btn-sm"
                onClick={() => {
                  onClose();
                  onOpenSettings();
                }}
              >
                <Settings2 size={15} />
                <span>前往 AI 設定填入 Gemini API Key</span>
              </button>
            </div>
          ) : (
            <>
              <div className="form-group">
                <label className="field-label">選擇文章難度（全民英檢分級）</label>
                <div className="scope-pills">
                  {GEPT_LEVEL_ORDER.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      disabled={isGenerating}
                      className={`scope-pill ${level === lvl ? 'is-active' : ''}`}
                      onClick={() => setLevel(lvl)}
                    >
                      {GEPT_LEVELS[lvl].labelZh}（{GEPT_LEVELS[lvl].cefr}）
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="field-label">選擇感興趣的主題</label>
                <div className="scope-pills">
                  {SUGGESTED_TOPICS.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      disabled={isGenerating}
                      className={`scope-pill ${
                        !customTopic.trim() && selectedChip === topic
                          ? 'is-active'
                          : ''
                      }`}
                      onClick={() => {
                        setSelectedChip(topic);
                        setCustomTopic('');
                      }}
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="ai-custom-topic" className="field-label">
                  或自由輸入指定題材（選填，中英文皆可）
                </label>
                <input
                  id="ai-custom-topic"
                  type="text"
                  disabled={isGenerating}
                  placeholder="例如：去京都自助旅行、遠距面試技巧、手沖咖啡文化..."
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                />
              </div>

              {error && <p className="field-error">{error}</p>}

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={isGenerating}
                  onClick={onClose}
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="btn btn-ai"
                  disabled={isGenerating}
                >
                  {isGenerating ? (
                    <>
                      <Loader2 size={16} className="spin" />
                      <span>Gemini 正在撰寫全新文章...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} />
                      <span>立即生成約 2 分鐘新文章</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
};
