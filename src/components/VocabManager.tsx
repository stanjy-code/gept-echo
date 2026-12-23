import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Circle,
  Download,
  Search,
  Trash2,
  Volume2,
} from 'lucide-react';
import { GEPT_LEVELS, GEPT_LEVEL_ORDER, GeptLevel, SavedVocabItem, getLevelMeta } from '../types';
import { speakPronunciation } from '../services/ttsService';
import { exportVocabCsv } from '../services/storageService';

interface VocabManagerProps {
  items: SavedVocabItem[];
  preferredVoiceUri: string;
  onToggleMastered: (id: string) => void;
  onDeleteItem: (id: string) => void;
}

export const VocabManager: React.FC<VocabManagerProps> = ({
  items,
  preferredVoiceUri,
  onToggleMastered,
  onDeleteItem,
}) => {
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<'all' | GeptLevel>('all');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'learning' | 'mastered'
  >('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (levelFilter !== 'all' && item.level !== levelFilter) return false;
      if (statusFilter === 'learning' && item.mastered) return false;
      if (statusFilter === 'mastered' && !item.mastered) return false;
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.meaningZh.toLowerCase().includes(q) ||
        item.meaningEn.toLowerCase().includes(q) ||
        item.contextSentence.toLowerCase().includes(q)
      );
    });
  }, [items, search, levelFilter, statusFilter]);

  const masteredCount = items.filter((i) => i.mastered).length;

  return (
    <section className="card vocab-page">
      <div className="vocab-header">
        <div>
          <h2 className="section-title">
            <Bookmark size={20} className="accent-icon" />
            <span>我的生字表</span>
          </h2>
          <p className="section-subtitle">
            共收錄 <strong>{items.length}</strong> 個單字（已精熟 {masteredCount}{' '}
            個、學習中 {items.length - masteredCount} 個）
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={items.length === 0}
          onClick={() => exportVocabCsv(items)}
        >
          <Download size={15} />
          <span>匯出 CSV</span>
        </button>
      </div>

      {/* 搜尋與篩選 */}
      <div className="vocab-filters">
        <div className="search-input-wrap">
          <Search size={16} className="search-icon" />
          <input
            type="search"
            placeholder="搜尋英文單字、中文解釋或例句..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-pills">
          {(['all', ...GEPT_LEVEL_ORDER] as const).map(
            (lvl) => (
              <button
                key={lvl}
                type="button"
                className={`scope-pill ${levelFilter === lvl ? 'is-active' : ''}`}
                onClick={() => setLevelFilter(lvl)}
              >
                {lvl === 'all' ? '全部程度' : GEPT_LEVELS[lvl].labelZh}
              </button>
            )
          )}
        </div>

        <div className="filter-pills">
          {(
            [
              ['all', '全部狀態'],
              ['learning', '學習中'],
              ['mastered', '已精熟'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              className={`scope-pill ${statusFilter === val ? 'is-active' : ''}`}
              onClick={() => setStatusFilter(val)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="empty-state-box">
          <p>你的生字表目前是空的。</p>
          <p className="muted-text">
            回到「聽說練習」分頁，點擊或滑鼠反白文章中不熟悉的單字，查詢字典後即可一鍵加入生字表！
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state-box">
          <p>找不到符合篩選條件的單字。</p>
        </div>
      ) : (
        <div className="vocab-grid">
          {filtered.map((item) => {
            const lvl = getLevelMeta(item.level);
            return (
              <article
                key={item.id}
                className={`vocab-card ${item.mastered ? 'is-mastered' : ''}`}
              >
                <div className="vocab-card-top">
                  <div>
                    <div className="vocab-word-row">
                      <h3>{item.word}</h3>
                      {item.partOfSpeech && (
                        <span className="pos-badge">{item.partOfSpeech}</span>
                      )}
                      <span
                        className="level-pill-sm"
                        style={{
                          backgroundColor: lvl.badgeBg,
                          color: lvl.badgeText,
                        }}
                      >
                        {lvl.labelZh}
                      </span>
                    </div>
                    {item.phonetic && (
                      <p className="vocab-phonetic">{item.phonetic}</p>
                    )}
                  </div>

                  <div className="vocab-card-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() =>
                        speakPronunciation(
                          item.word,
                          item.audioUrl,
                          preferredVoiceUri
                        )
                      }
                      title="播放發音"
                      aria-label={`播放 ${item.word} 發音`}
                    >
                      <Volume2 size={16} />
                    </button>
                    <button
                      type="button"
                      className={`icon-btn ${item.mastered ? 'is-done' : ''}`}
                      onClick={() => onToggleMastered(item.id)}
                      title={item.mastered ? '取消精熟標記' : '標記為已精熟'}
                      aria-label={item.mastered ? '取消精熟標記' : '標記為已精熟'}
                    >
                      {item.mastered ? (
                        <CheckCircle2 size={17} />
                      ) : (
                        <Circle size={17} />
                      )}
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn-danger"
                      onClick={() => onDeleteItem(item.id)}
                      title="移除生字"
                      aria-label={`移除 ${item.word}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <p className="vocab-meaning-zh">{item.meaningZh}</p>
                <p className="vocab-meaning-en">{item.meaningEn}</p>

                {item.contextSentence && (
                  <p className="vocab-context">「{item.contextSentence}」</p>
                )}

                <div className="vocab-footer">
                  <span>來源：{item.articleTitle}</span>
                  <span>
                    {new Date(item.savedAt).toLocaleDateString('zh-TW')}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
