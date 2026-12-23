import React, { useMemo, useState } from 'react';
import { ArrowRight, History, Trash2, Trophy } from 'lucide-react';
import { GEPT_LEVELS, GEPT_LEVEL_ORDER, GeptLevel, SpeakingAttempt, getLevelMeta } from '../types';

interface HistoryViewProps {
  attempts: SpeakingAttempt[];
  onJumpToArticle: (level: GeptLevel, articleId: string) => void;
  onDeleteAttempt: (id: string) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  attempts,
  onJumpToArticle,
  onDeleteAttempt,
}) => {
  const [levelFilter, setLevelFilter] = useState<'all' | GeptLevel>('all');

  const filtered = useMemo(() => {
    if (levelFilter === 'all') return attempts;
    return attempts.filter((a) => a.level === levelFilter);
  }, [attempts, levelFilter]);

  const stats = useMemo(() => {
    if (attempts.length === 0) {
      return { avg: 0, best: 0, totalMin: 0 };
    }
    const sum = attempts.reduce((acc, a) => acc + a.overallScore, 0);
    const best = Math.max(...attempts.map((a) => a.overallScore));
    const totalSec = attempts.reduce((acc, a) => acc + a.durationSec, 0);
    return {
      avg: Math.round(sum / attempts.length),
      best,
      totalMin: Math.max(1, Math.round(totalSec / 60)),
    };
  }, [attempts]);

  return (
    <section className="card history-page">
      <div className="vocab-header">
        <div>
          <h2 className="section-title">
            <History size={20} className="accent-icon" />
            <span>全部錄音與評分紀錄</span>
          </h2>
          <p className="section-subtitle">
            保留每一篇、每一次的口說錄音與 AI 診斷結果，方便長期追蹤進步幅度。
          </p>
        </div>
      </div>

      {/* 統計卡片 */}
      <div className="stats-row">
        <div className="stat-box">
          <span>累計錄音次數</span>
          <strong>{attempts.length} 次</strong>
        </div>
        <div className="stat-box">
          <span>平均綜合評分</span>
          <strong>{stats.avg} 分</strong>
        </div>
        <div className="stat-box">
          <span>
            <Trophy size={14} className="inline-icon" /> 歷史最高分
          </span>
          <strong>{stats.best} 分</strong>
        </div>
        <div className="stat-box">
          <span>累積開口時長</span>
          <strong>約 {stats.totalMin} 分鐘</strong>
        </div>
      </div>

      <div className="filter-pills" style={{ marginBottom: '1rem' }}>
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

      {filtered.length === 0 ? (
        <div className="empty-state-box">
          <p>目前還沒有錄音紀錄。</p>
          <p className="muted-text">
            前往「聽說練習」完成第一次跟讀錄音，這裡就會完整保存你的每次成績與問題字標記！
          </p>
        </div>
      ) : (
        <div className="history-list">
          {filtered.map((att) => {
            const lvl = getLevelMeta(att.level);
            const issueCount = att.wordEvaluations.filter(
              (w) => w.status === 'mispronounced' || w.status === 'missed'
            ).length;

            return (
              <div key={att.id} className="history-row">
                <div className="history-row-left">
                  <div
                    className={`score-badge tone-${
                      att.overallScore >= 82
                        ? 'high'
                        : att.overallScore >= 60
                        ? 'mid'
                        : 'low'
                    }`}
                  >
                    <span className="score-num">{att.overallScore}</span>
                    <span className="score-unit">分</span>
                  </div>
                  <div>
                    <div className="attempt-title-row">
                      <strong>{att.articleTitle}</strong>
                      <span
                        className="level-pill-sm"
                        style={{
                          backgroundColor: lvl.badgeBg,
                          color: lvl.badgeText,
                        }}
                      >
                        {lvl.labelZh}
                      </span>
                      <span className="mini-pill">
                        {att.scopeType === 'full'
                          ? '整篇'
                          : `第 ${(att.paragraphIndex ?? 0) + 1} 段`}
                      </span>
                    </div>
                    <p className="attempt-submeta">
                      {new Date(att.createdAt).toLocaleString('zh-TW')} · 語速{' '}
                      {att.wpm} 字/分 · 問題單字 {issueCount} 處 ·{' '}
                      {att.engine === 'gemini-ai' ? 'Gemini AI' : '內建 AI'}
                    </p>
                  </div>
                </div>

                <div className="history-row-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onJumpToArticle(att.level, att.articleId)}
                  >
                    <span>查看標記與回放</span>
                    <ArrowRight size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    onClick={() => onDeleteAttempt(att.id)}
                    title="刪除此紀錄"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
