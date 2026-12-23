import React, { useState } from 'react';
import { FilePlus2, X } from 'lucide-react';
import { GEPT_LEVELS, GEPT_LEVEL_ORDER, GeptLevel } from '../types';

interface CustomArticleModalProps {
  open: boolean;
  defaultLevel: GeptLevel;
  onCreate: (title: string, rawText: string, level: GeptLevel) => void;
  onClose: () => void;
}

export const CustomArticleModal: React.FC<CustomArticleModalProps> = ({
  open,
  defaultLevel,
  onCreate,
  onClose,
}) => {
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [level, setLevel] = useState<GeptLevel>(defaultLevel);
  const [error, setError] = useState('');

  if (!open) return null;

  const wordCount = text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (wordCount < 15) {
      setError('請貼上至少 15 個英文單字以上的文章內容。');
      return;
    }
    onCreate(title, text, level);
    setTitle('');
    setText('');
    setError('');
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-label="新增自訂練習文章"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="drawer-title-group">
            <FilePlus2 size={18} className="accent-icon" />
            <h2>新增自訂英文練習文章</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="關閉"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          <div className="form-group">
            <label htmlFor="custom-title" className="field-label">
              文章標題
            </label>
            <input
              id="custom-title"
              type="text"
              placeholder="例如：My Presentation Script / BBC News Practice"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="field-label">對應英檢程度（用於語速標準）</label>
            <div className="scope-pills">
              {GEPT_LEVEL_ORDER.map(
                (lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    className={`scope-pill ${level === lvl ? 'is-active' : ''}`}
                    onClick={() => setLevel(lvl)}
                  >
                    {GEPT_LEVELS[lvl].labelZh}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="form-group">
            <div className="label-between">
              <label htmlFor="custom-text" className="field-label">
                英文文章內文（建議 250～320 字，約 2 分鐘）
              </label>
              <span className="muted-text">目前：{wordCount} 字</span>
            </div>
            <textarea
              id="custom-text"
              rows={8}
              placeholder="請貼上英文文章，以空白行分隔段落..."
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setError('');
              }}
            />
            {error && <p className="field-error">{error}</p>}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              取消
            </button>
            <button type="submit" className="btn btn-primary">
              建立並開始練習
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
