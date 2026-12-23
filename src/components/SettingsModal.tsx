import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Loader2, RefreshCw, Settings2, ShieldCheck, X, XCircle } from 'lucide-react';
import { AppSettings } from '../types';
import { getRecorderCapabilities } from '../services/recorderService';
import { isTtsSupported } from '../services/ttsService';
import { GeminiModelOption, listAvailableGeminiModels } from '../services/geminiService';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  onSave: (next: AppSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [showKey, setShowKey] = useState(false);
  const [availableModels, setAvailableModels] = useState<GeminiModelOption[]>([]);
  const [checkingModels, setCheckingModels] = useState(false);
  const [checkMsg, setCheckMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(settings);
      setCheckMsg(null);
    }
  }, [open, settings]);

  const handleCheckModels = async () => {
    if (!draft.geminiApiKey.trim()) return;
    setCheckingModels(true);
    setCheckMsg(null);
    try {
      const list = await listAvailableGeminiModels(draft.geminiApiKey);
      setAvailableModels(list);
      if (list.length > 0) {
        setCheckMsg(`連線成功！已偵測到 ${list.length} 個可用模型。`);
      } else {
        setCheckMsg('無法取得模型清單，請確認 API Key 是否正確。');
      }
    } catch {
      setCheckMsg('連線檢測失敗，請檢查網路或 API Key。');
    } finally {
      setCheckingModels(false);
    }
  };

  const caps = useMemo(
    () => ({
      tts: isTtsSupported(),
      ...getRecorderCapabilities(),
    }),
    []
  );

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-label="AI 評分與應用程式設定"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="drawer-title-group">
            <Settings2 size={18} className="accent-icon" />
            <h2>AI 評分與學習設定</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="關閉設定"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          {/* 瀏覽器相容性診斷 */}
          <div className="diag-panel">
            <h3>目前瀏覽器支援狀態（Safari / Edge 相容檢查）</h3>
            <div className="cap-grid">
              <div className="cap-item">
                {caps.tts ? (
                  <CheckCircle2 size={15} className="cap-ok" />
                ) : (
                  <XCircle size={15} className="cap-bad" />
                )}
                <span>語音朗讀（TTS）</span>
              </div>
              <div className="cap-item">
                {caps.hasMediaRecorder ? (
                  <CheckCircle2 size={15} className="cap-ok" />
                ) : (
                  <XCircle size={15} className="cap-bad" />
                )}
                <span>麥克風錄音（MediaRecorder）</span>
              </div>
              <div className="cap-item">
                {caps.hasSpeechRecognition ? (
                  <CheckCircle2 size={15} className="cap-ok" />
                ) : (
                  <XCircle size={15} className="cap-bad" />
                )}
                <span>瀏覽器即時語音辨識</span>
              </div>
              <div className="cap-item">
                {caps.isSecureContext ? (
                  <CheckCircle2 size={15} className="cap-ok" />
                ) : (
                  <XCircle size={15} className="cap-bad" />
                )}
                <span>安全連線（HTTPS / localhost）</span>
              </div>
            </div>
          </div>

          {/* 顯示設定 */}
          <div className="form-group">
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={draft.showZhHints}
                onChange={(e) =>
                  setDraft({ ...draft, showZhHints: e.target.checked })
                }
              />
              <span>顯示文章中文副標題</span>
            </label>
          </div>

          <hr className="modal-divider" />

          {/* 選配 Gemini AI 深度音訊評測 */}
          <div className="form-group">
            <label htmlFor="gemini-key" className="field-label">
              Gemini API Key（選填｜啟用真實音訊 AI 深度口說教練）
            </label>
            <p className="field-hint">
              不填也能直接使用內建 AI 語音辨識與發音對齊評分。若填入免費的 Google Gemini
              API Key，系統可直接將你的實際錄音檔交給 Gemini 分析母音、子音、重音與語調（特別適合手機
              Safari 使用）。
            </p>
            <div className="input-with-btn">
              <input
                id="gemini-key"
                type={showKey ? 'text' : 'password'}
                placeholder="AIza..."
                value={draft.geminiApiKey}
                onChange={(e) => {
                  const val = e.target.value;
                  const becameNonEmpty = !draft.geminiApiKey.trim() && Boolean(val.trim());
                  setDraft({
                    ...draft,
                    geminiApiKey: val,
                    autoUseGemini: becameNonEmpty ? true : draft.autoUseGemini,
                  });
                }}
                autoComplete="off"
              />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowKey((s) => !s)}
                aria-label={showKey ? '隱藏金鑰' : '顯示金鑰'}
              >
                {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <p className="security-note">
              <ShieldCheck size={14} />
              <span>
                金鑰僅儲存在你這台裝置的瀏覽器本機空間（localStorage），絕不會上傳到任何第三方伺服器。
              </span>
            </p>
          </div>

          <div className="form-group">
            <div className="label-between">
              <label htmlFor="gemini-model" className="field-label">
                Gemini 模型版本（404 時會自動切換可用模型）
              </label>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={!draft.geminiApiKey.trim() || checkingModels}
                onClick={handleCheckModels}
              >
                {checkingModels ? (
                  <Loader2 size={13} className="spin" />
                ) : (
                  <RefreshCw size={13} />
                )}
                <span>偵測可用模型</span>
              </button>
            </div>
            <select
              id="gemini-model"
              value={draft.geminiModel}
              onChange={(e) =>
                setDraft({ ...draft, geminiModel: e.target.value })
              }
            >
              <option value="gemini-3.5-flash-lite">
                gemini-3.5-flash-lite（推薦：新用戶預設、快速支援音訊評測）
              </option>
              <option value="gemini-3.5-flash">
                gemini-3.5-flash（進階快速模型）
              </option>
              <option value="gemini-2.5-flash-lite">
                gemini-2.5-flash-lite（輕量備援）
              </option>
              {availableModels
                .filter(
                  (m) =>
                    ![
                      'gemini-3.5-flash-lite',
                      'gemini-3.5-flash',
                      'gemini-2.5-flash-lite',
                    ].includes(m.id)
                )
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id}（{m.displayName}）
                  </option>
                ))}
            </select>
            {checkMsg && <p className="field-hint">{checkMsg}</p>}
          </div>

          <div className="form-group">
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={draft.autoUseGemini}
                disabled={!draft.geminiApiKey.trim()}
                onChange={(e) =>
                  setDraft({ ...draft, autoUseGemini: e.target.checked })
                }
              />
              <span>每次停止錄音後，自動呼叫 Gemini AI 進行深度音訊評分</span>
            </label>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              取消
            </button>
            <button type="submit" className="btn btn-primary">
              儲存設定
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
