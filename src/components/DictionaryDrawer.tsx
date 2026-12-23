import React from 'react';
import {
  BookmarkCheck,
  BookmarkPlus,
  Loader2,
  Volume2,
  X,
  BookMarked,
} from 'lucide-react';
import { DictionaryResult } from '../types';
import { speakPronunciation } from '../services/ttsService';

interface DictionaryDrawerProps {
  open: boolean;
  loading: boolean;
  queryWord: string;
  contextSentence: string;
  result: DictionaryResult | null;
  error: string | null;
  isSaved: boolean;
  preferredVoiceUri: string;
  onClose: () => void;
  onToggleSave: () => void;
}

export const DictionaryDrawer: React.FC<DictionaryDrawerProps> = ({
  open,
  loading,
  queryWord,
  contextSentence,
  result,
  error,
  isSaved,
  preferredVoiceUri,
  onClose,
  onToggleSave,
}) => {
  if (!open) return null;

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside
        className="dictionary-drawer"
        role="dialog"
        aria-label="英語單字字典"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-handle" />
        <div className="drawer-header">
          <div className="drawer-title-group">
            <BookMarked size={18} className="accent-icon" />
            <h2>即時英漢字典</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="關閉字典"
          >
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {loading ? (
            <div className="drawer-loading">
              <Loader2 size={24} className="spin" />
              <p>正在查詢「{queryWord}」釋義與發音...</p>
            </div>
          ) : error ? (
            <div className="drawer-error">
              <p>{error}</p>
            </div>
          ) : result ? (
            <>
              <div className="dict-word-hero">
                <div>
                  <div className="dict-word-row">
                    <h3 className="dict-word">{result.word}</h3>
                    {result.partOfSpeech && (
                      <span className="pos-badge">{result.partOfSpeech}</span>
                    )}
                  </div>
                  {result.phonetic && (
                    <p className="dict-phonetic">{result.phonetic}</p>
                  )}
                </div>

                <div className="dict-hero-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      speakPronunciation(
                        result.word,
                        result.audioUrl,
                        preferredVoiceUri
                      )
                    }
                    title="播放單字發音"
                  >
                    <Volume2 size={16} />
                    <span>發音</span>
                  </button>

                  <button
                    type="button"
                    className={`btn btn-sm ${
                      isSaved ? 'btn-saved' : 'btn-primary'
                    }`}
                    onClick={onToggleSave}
                  >
                    {isSaved ? (
                      <>
                        <BookmarkCheck size={16} />
                        <span>已存生字表</span>
                      </>
                    ) : (
                      <>
                        <BookmarkPlus size={16} />
                        <span>加入生字表</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* 中文釋義 */}
              <div className="dict-zh-box">
                <span className="dict-section-label">繁體中文解釋</span>
                <p className="dict-zh-meaning">{result.meaningZh}</p>
              </div>

              {/* 英文釋義與例句 */}
              <div className="dict-section">
                <span className="dict-section-label">英英釋義與例句</span>
                {result.definitions.length > 0 ? (
                  <ul className="dict-def-list">
                    {result.definitions.map((d, idx) => (
                      <li key={idx} className="dict-def-item">
                        {d.partOfSpeech && (
                          <span className="def-pos">{d.partOfSpeech}</span>
                        )}
                        <p className="def-en">{d.definition}</p>
                        {d.example && (
                          <p className="def-example">“{d.example}”</p>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="def-en">{result.meaningEn}</p>
                )}
              </div>

              {/* 原文句子脈絡 */}
              {contextSentence && (
                <div className="dict-context-box">
                  <span className="dict-section-label">文章原句脈絡</span>
                  <p className="dict-context-text">{contextSentence}</p>
                </div>
              )}
            </>
          ) : null}
        </div>
      </aside>
    </div>
  );
};
