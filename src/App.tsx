import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  Headphones,
  History,
  Settings2,
} from 'lucide-react';
import {
  AppSettings,
  Article,
  DictionaryResult,
  GEPT_LEVELS,
  GEPT_LEVEL_ORDER,
  GeptLevel,
  PlaybackSpeed,
  SavedVocabItem,
  SpeakingAttempt,
} from './types';
import { ARTICLES, createCustomArticle } from './data/articles';
import { ARTICLE_AUDIO_MANIFEST } from './data/audioManifest';
import {
  LoopMode,
  NEURAL_VOICE_URI,
  SentenceRange,
  SentenceTtsController,
  VoiceOption,
  getEnglishVoices,
  subscribeVoicesChanged,
} from './services/ttsService';
import { lookupWord, normalizeLookupText } from './services/dictionaryService';
import {
  loadCustomArticles,
  loadSettings,
  loadVocabList,
  saveCustomArticles,
  saveSettings,
  saveVocabList,
} from './services/storageService';
import { deleteAttemptById, loadAllAttempts } from './services/dbService';
import { generateGeptArticleWithGemini } from './services/geminiService';
import { ArticleReader } from './components/ArticleReader';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { DictionaryDrawer } from './components/DictionaryDrawer';
import { SpeakingStudio } from './components/SpeakingStudio';
import { VocabManager } from './components/VocabManager';
import { HistoryView } from './components/HistoryView';
import { SettingsModal } from './components/SettingsModal';
import { CustomArticleModal } from './components/CustomArticleModal';
import { GenerateArticleModal } from './components/GenerateArticleModal';

type ActiveTab = 'practice' | 'vocab' | 'history';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('practice');
  const [selectedLevel, setSelectedLevel] = useState<GeptLevel>('intermediate');
  const [customArticles, setCustomArticles] = useState<Article[]>(() =>
    loadCustomArticles()
  );

  const allArticles = useMemo(
    () => [...customArticles, ...ARTICLES],
    [customArticles]
  );

  const levelArticles = useMemo(
    () => allArticles.filter((a) => a.level === selectedLevel),
    [allArticles, selectedLevel]
  );

  const [currentArticleId, setCurrentArticleId] = useState<string>(
    () => ARTICLES[0].id
  );

  const currentArticle = useMemo(() => {
    return (
      allArticles.find((a) => a.id === currentArticleId) ??
      levelArticles[0] ??
      ARTICLES[0]
    );
  }, [allArticles, currentArticleId, levelArticles]);

  const flatSentences = useMemo(
    () => currentArticle.paragraphs.flat(),
    [currentArticle]
  );

  const paragraphRanges = useMemo<SentenceRange[]>(() => {
    const ranges: SentenceRange[] = [];
    let cursor = 0;
    for (const para of currentArticle.paragraphs) {
      const startIdx = cursor;
      const endIdx = cursor + para.length - 1;
      ranges.push({ startIdx, endIdx });
      cursor += para.length;
    }
    return ranges;
  }, [currentArticle]);

  const currentAudioAsset = useMemo(
    () => ARTICLE_AUDIO_MANIFEST[currentArticle.id] ?? null,
    [currentArticle.id]
  );

  // 設定、生字表、錄音紀錄
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [vocabList, setVocabList] = useState<SavedVocabItem[]>(() =>
    loadVocabList()
  );
  const [allAttempts, setAllAttempts] = useState<SpeakingAttempt[]>([]);

  // 播放器狀態
  const ttsRef = useRef<SentenceTtsController | null>(null);
  if (!ttsRef.current) {
    ttsRef.current = new SentenceTtsController();
  }
  const [speed, setSpeed] = useState<PlaybackSpeed>(1.0);
  const [loopMode, setLoopMode] = useState<LoopMode>('none');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isShadowingPause, setIsShadowingPause] = useState(false);
  const [activeSentenceIdx, setActiveSentenceIdx] = useState<number>(0);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const [voices, setVoices] = useState<VoiceOption[]>([]);

  // 字典狀態
  const [dictOpen, setDictOpen] = useState(false);
  const [dictLoading, setDictLoading] = useState(false);
  const [dictQuery, setDictQuery] = useState('');
  const [dictContext, setDictContext] = useState('');
  const [dictResult, setDictResult] = useState<DictionaryResult | null>(null);
  const [dictError, setDictError] = useState<string | null>(null);

  // 彈窗狀態
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [generateModalOpen, setGenerateModalOpen] = useState(false);
  const [isGeneratingArticle, setIsGeneratingArticle] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  // 初始化載入語音清單與 IndexedDB 錄音紀錄
  useEffect(() => {
    const refreshVoices = () => setVoices(getEnglishVoices());
    refreshVoices();
    const unsub = subscribeVoicesChanged(refreshVoices);

    loadAllAttempts()
      .then((list) => setAllAttempts(list))
      .catch(() => {});

    const handlePageHide = () => ttsRef.current?.stop();
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      unsub();
      window.removeEventListener('pagehide', handlePageHide);
      ttsRef.current?.stop();
    };
  }, []);

  // 同步 TTS 設定
  useEffect(() => {
    ttsRef.current?.configure({
      speed,
      loopMode,
      shadowingPauseMode: settings.shadowingPauseMode,
      preferredVoiceUri: settings.preferredVoiceUri || NEURAL_VOICE_URI,
    });
  }, [
    speed,
    loopMode,
    settings.shadowingPauseMode,
    settings.preferredVoiceUri,
  ]);

  const stopPlayback = useCallback(() => {
    ttsRef.current?.stop();
    setIsPlaying(false);
    setIsShadowingPause(false);
  }, []);

  // 切換文章時停止播放並重設句子位置
  useEffect(() => {
    stopPlayback();
    setActiveSentenceIdx(0);
    setTtsError(null);
  }, [currentArticle.id, stopPlayback]);

  // 切換全民英檢程度：立刻挑一篇該等級的 ~2 分鐘文章
  const handleSelectLevel = (level: GeptLevel) => {
    setSelectedLevel(level);
    setActiveTab('practice');
    const candidates = allArticles.filter((a) => a.level === level);
    if (candidates.length === 0) return;

    // 若使用者重複點擊同一程度，隨機換另一篇；否則從該等級挑一篇
    const others = candidates.filter((a) => a.id !== currentArticleId);
    const pool = others.length > 0 ? others : candidates;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    setCurrentArticleId(picked.id);
  };

  const handleNextArticle = () => {
    if (levelArticles.length <= 1) return;
    const idx = levelArticles.findIndex((a) => a.id === currentArticle.id);
    const next = levelArticles[(idx + 1) % levelArticles.length];
    setCurrentArticleId(next.id);
  };

  const playFromSentence = useCallback(
    (index: number) => {
      setTtsError(null);
      setIsShadowingPause(false);
      setIsPlaying(true);
      setActiveSentenceIdx(index);

      ttsRef.current?.configure({
        speed,
        loopMode,
        shadowingPauseMode: settings.shadowingPauseMode,
        preferredVoiceUri: settings.preferredVoiceUri || NEURAL_VOICE_URI,
      });

      ttsRef.current?.play(
        flatSentences,
        index,
        {
          onSentenceStart: (flatIdx) => {
            setActiveSentenceIdx(flatIdx);
            setIsShadowingPause(false);
          },
          onShadowingPause: () => {
            setIsShadowingPause(true);
          },
          onComplete: () => {
            setIsPlaying(false);
            setIsShadowingPause(false);
          },
          onError: (msg) => {
            setIsPlaying(false);
            setIsShadowingPause(false);
            setTtsError(msg);
          },
        },
        currentAudioAsset,
        paragraphRanges
      );
    },
    [
      flatSentences,
      paragraphRanges,
      currentAudioAsset,
      speed,
      loopMode,
      settings.shadowingPauseMode,
      settings.preferredVoiceUri,
    ]
  );

  const activeParagraphIdx = useMemo(() => {
    const found = paragraphRanges.findIndex(
      (r) => activeSentenceIdx >= r.startIdx && activeSentenceIdx <= r.endIdx
    );
    return found >= 0 ? found : 0;
  }, [paragraphRanges, activeSentenceIdx]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopPlayback();
    } else {
      const startAt =
        activeSentenceIdx >= flatSentences.length - 1 ? 0 : activeSentenceIdx;
      playFromSentence(startAt);
    }
  };

  const handlePrevSentence = () => {
    const prev = Math.max(0, activeSentenceIdx - 1);
    if (isPlaying) {
      playFromSentence(prev);
    } else {
      setActiveSentenceIdx(prev);
    }
  };

  const handleNextSentence = () => {
    const next = Math.min(flatSentences.length - 1, activeSentenceIdx + 1);
    if (isPlaying) {
      playFromSentence(next);
    } else {
      setActiveSentenceIdx(next);
    }
  };

  // 查字典
  const handleLookupWord = async (rawWord: string, contextSentence: string) => {
    setDictOpen(true);
    setDictLoading(true);
    setDictQuery(rawWord);
    setDictContext(contextSentence);
    setDictError(null);
    setDictResult(null);

    try {
      const res = await lookupWord(rawWord, currentArticle.glossary);
      setDictResult(res);
    } catch (err) {
      setDictError(err instanceof Error ? err.message : '查詢字典時發生錯誤。');
    } finally {
      setDictLoading(false);
    }
  };

  const savedWordSet = useMemo(() => {
    const set = new Set<string>();
    for (const item of vocabList) {
      set.add(item.normalizedWord);
      set.add(normalizeLookupText(item.word));
    }
    return set;
  }, [vocabList]);

  const isDictResultSaved = useMemo(() => {
    if (!dictResult) return false;
    return savedWordSet.has(dictResult.normalizedWord);
  }, [dictResult, savedWordSet]);

  const handleToggleSaveDictWord = () => {
    if (!dictResult) return;

    if (isDictResultSaved) {
      const next = vocabList.filter(
        (v) => v.normalizedWord !== dictResult.normalizedWord
      );
      setVocabList(next);
      saveVocabList(next);
      return;
    }

    const newItem: SavedVocabItem = {
      id: `vocab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      word: dictResult.word,
      normalizedWord: dictResult.normalizedWord,
      phonetic: dictResult.phonetic,
      partOfSpeech: dictResult.partOfSpeech,
      meaningZh: dictResult.meaningZh,
      meaningEn: dictResult.meaningEn,
      example: dictResult.definitions[0]?.example,
      contextSentence: dictContext,
      articleId: currentArticle.id,
      articleTitle: currentArticle.title,
      level: currentArticle.level,
      audioUrl: dictResult.audioUrl,
      savedAt: Date.now(),
      mastered: false,
    };

    const next = [newItem, ...vocabList];
    setVocabList(next);
    saveVocabList(next);
  };

  const handleToggleVocabMastered = (id: string) => {
    const next = vocabList.map((v) =>
      v.id === id ? { ...v, mastered: !v.mastered } : v
    );
    setVocabList(next);
    saveVocabList(next);
  };

  const handleDeleteVocab = (id: string) => {
    const next = vocabList.filter((v) => v.id !== id);
    setVocabList(next);
    saveVocabList(next);
  };

  const handleSaveSettings = (next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleCreateCustomArticle = (
    title: string,
    rawText: string,
    level: GeptLevel
  ) => {
    const created = createCustomArticle(title, rawText, level);
    const nextList = [created, ...customArticles];
    setCustomArticles(nextList);
    saveCustomArticles(nextList);
    setSelectedLevel(level);
    setCurrentArticleId(created.id);
    setActiveTab('practice');
  };

  const handleGenerateAiArticle = async (level: GeptLevel, topic: string) => {
    setGenerateError(null);
    setIsGeneratingArticle(true);
    try {
      const existingTitles = allArticles
        .filter((a) => a.level === level)
        .map((a) => a.title);
      const generated = await generateGeptArticleWithGemini({
        apiKey: settings.geminiApiKey,
        model: settings.geminiModel,
        level,
        topic,
        existingTitles,
      });
      const nextList = [generated, ...customArticles];
      setCustomArticles(nextList);
      saveCustomArticles(nextList);
      setSelectedLevel(level);
      setCurrentArticleId(generated.id);
      setActiveTab('practice');
      setGenerateModalOpen(false);
    } catch (err) {
      setGenerateError(
        err instanceof Error ? err.message : 'AI 生成文章失敗，請稍後再試。'
      );
    } finally {
      setIsGeneratingArticle(false);
    }
  };

  const handleDeleteCustomArticle = (articleId: string) => {
    const nextList = customArticles.filter((a) => a.id !== articleId);
    setCustomArticles(nextList);
    saveCustomArticles(nextList);
    const fallback = ARTICLES.find((a) => a.level === selectedLevel) ?? ARTICLES[0];
    setCurrentArticleId(fallback.id);
  };

  const currentArticleAttempts = useMemo(
    () => allAttempts.filter((a) => a.articleId === currentArticle.id),
    [allAttempts, currentArticle.id]
  );

  const handleAttemptAdded = (attempt: SpeakingAttempt) => {
    setAllAttempts((prev) => [attempt, ...prev]);
  };

  const handleAttemptUpdated = (attempt: SpeakingAttempt) => {
    setAllAttempts((prev) =>
      prev.map((item) => (item.id === attempt.id ? attempt : item))
    );
  };

  const handleAttemptDeleted = async (attemptId: string) => {
    await deleteAttemptById(attemptId);
    setAllAttempts((prev) => prev.filter((item) => item.id !== attemptId));
  };

  return (
    <div className="app-shell">
      {/* 頂部導覽列 */}
      <header className="top-nav">
        <div className="nav-inner">
          <div className="brand-block">
            <div className="brand-mark">
              <Headphones size={20} />
            </div>
            <div>
              <span className="brand-name">GEPT Echo</span>
              <span className="brand-tagline">全民英檢聽說練功坊</span>
            </div>
          </div>

          <nav className="desktop-tabs" aria-label="主功能分頁">
            <button
              type="button"
              className={`nav-tab ${activeTab === 'practice' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('practice')}
            >
              <BookOpen size={16} />
              <span>聽說練習</span>
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'vocab' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('vocab')}
            >
              <Bookmark size={16} />
              <span>生字表</span>
              {vocabList.length > 0 && (
                <span className="tab-count">{vocabList.length}</span>
              )}
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'history' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('history')}
            >
              <History size={16} />
              <span>錄音紀錄</span>
              {allAttempts.length > 0 && (
                <span className="tab-count">{allAttempts.length}</span>
              )}
            </button>
          </nav>

          <button
            type="button"
            className={`btn btn-ghost btn-sm settings-trigger ${
              settings.geminiApiKey ? 'has-ai-key' : ''
            }`}
            onClick={() => setSettingsOpen(true)}
          >
            <Settings2 size={16} />
            <span>{settings.geminiApiKey ? 'AI 已連結' : 'AI 設定'}</span>
          </button>
        </div>
      </header>

      <main className="main-content">
        {activeTab === 'practice' && (
          <>
            {/* 全民英檢分級選擇列 */}
            <section className="level-strip" aria-label="選擇全民英檢分級">
              {GEPT_LEVEL_ORDER.map((lvlId) => {
                const meta = GEPT_LEVELS[lvlId];
                const isActive = selectedLevel === lvlId;
                return (
                  <button
                    key={lvlId}
                    type="button"
                    className={`level-card ${isActive ? 'is-active' : ''}`}
                    style={
                      isActive
                        ? {
                            borderColor: meta.accentColor,
                            boxShadow: `0 6px 20px -8px ${meta.accentColor}55`,
                          }
                        : undefined
                    }
                    onClick={() => handleSelectLevel(lvlId)}
                  >
                    <div className="level-card-top">
                      <span
                        className="level-card-title"
                        style={isActive ? { color: meta.accentColor } : undefined}
                      >
                        全民英檢・{meta.labelZh}
                      </span>
                      <span
                        className="level-cefr"
                        style={{
                          backgroundColor: meta.badgeBg,
                          color: meta.badgeText,
                        }}
                      >
                        {meta.cefr}
                      </span>
                    </div>
                    <p className="level-card-desc">{meta.description}</p>
                  </button>
                );
              })}
            </section>

            {/* 語速與逐句跟讀播放器 */}
            <AudioPlayerBar
              isPlaying={isPlaying}
              isShadowingPause={isShadowingPause}
              currentSentenceIdx={activeSentenceIdx}
              currentParagraphIdx={activeParagraphIdx}
              totalSentences={flatSentences.length}
              speed={speed}
              loopMode={loopMode}
              shadowingPauseMode={settings.shadowingPauseMode}
              hasNeuralAudio={Boolean(currentAudioAsset)}
              neuralVoiceLabel={currentAudioAsset?.voiceLabel}
              voices={voices}
              selectedVoiceUri={settings.preferredVoiceUri}
              ttsError={ttsError}
              onTogglePlay={handleTogglePlay}
              onPrevSentence={handlePrevSentence}
              onNextSentence={handleNextSentence}
              onChangeSpeed={setSpeed}
              onToggleLoopMode={(mode) =>
                setLoopMode((prev) => (prev === mode ? 'none' : mode))
              }
              onToggleShadowingPause={() =>
                handleSaveSettings({
                  ...settings,
                  shadowingPauseMode: !settings.shadowingPauseMode,
                })
              }
              onChangeVoice={(uri) =>
                handleSaveSettings({ ...settings, preferredVoiceUri: uri })
              }
            />

            {/* 文章閱讀與點選查字典區 */}
            <ArticleReader
              article={currentArticle}
              levelArticles={levelArticles}
              activeSentenceFlatIdx={
                isPlaying || activeSentenceIdx > 0 ? activeSentenceIdx : null
              }
              isPlaying={isPlaying}
              isShadowingPause={isShadowingPause}
              speed={speed}
              savedWordSet={savedWordSet}
              showZhHints={settings.showZhHints}
              fontSizeStep={settings.fontSizeStep ?? 0}
              onChangeFontSizeStep={(step) =>
                handleSaveSettings({ ...settings, fontSizeStep: step })
              }
              onSelectArticle={(id) => setCurrentArticleId(id)}
              onNextArticle={handleNextArticle}
              onOpenGenerateModal={() => {
                setGenerateError(null);
                setGenerateModalOpen(true);
              }}
              onOpenCustomModal={() => setCustomModalOpen(true)}
              onDeleteCustomArticle={handleDeleteCustomArticle}
              onPlayFromSentence={playFromSentence}
              onLookupWord={handleLookupWord}
            />

            {/* 跟讀錄音與 AI 評分區 */}
            <SpeakingStudio
              article={currentArticle}
              attempts={currentArticleAttempts}
              settings={settings}
              onAttemptAdded={handleAttemptAdded}
              onAttemptUpdated={handleAttemptUpdated}
              onAttemptDeleted={handleAttemptDeleted}
              onLookupWord={handleLookupWord}
              onOpenSettings={() => setSettingsOpen(true)}
              onStopTts={stopPlayback}
            />
          </>
        )}

        {activeTab === 'vocab' && (
          <VocabManager
            items={vocabList}
            preferredVoiceUri={settings.preferredVoiceUri}
            onToggleMastered={handleToggleVocabMastered}
            onDeleteItem={handleDeleteVocab}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            attempts={allAttempts}
            onJumpToArticle={(lvl, artId) => {
              setSelectedLevel(lvl);
              setCurrentArticleId(artId);
              setActiveTab('practice');
            }}
            onDeleteAttempt={handleAttemptDeleted}
          />
        )}
      </main>

      {/* 行動版底部導覽列（針對手機 Safari / Edge 單手操作優化） */}
      <nav className="mobile-bottom-nav" aria-label="行動版分頁切換">
        <button
          type="button"
          className={`mobile-tab ${activeTab === 'practice' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('practice')}
        >
          <BookOpen size={20} />
          <span>聽說練習</span>
        </button>
        <button
          type="button"
          className={`mobile-tab ${activeTab === 'vocab' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('vocab')}
        >
          <Bookmark size={20} />
          <span>生字表 ({vocabList.length})</span>
        </button>
        <button
          type="button"
          className={`mobile-tab ${activeTab === 'history' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <History size={20} />
          <span>紀錄 ({allAttempts.length})</span>
        </button>
      </nav>

      {/* 即時字典側邊/底部抽屜 */}
      <DictionaryDrawer
        open={dictOpen}
        loading={dictLoading}
        queryWord={dictQuery}
        contextSentence={dictContext}
        result={dictResult}
        error={dictError}
        isSaved={isDictResultSaved}
        preferredVoiceUri={settings.preferredVoiceUri}
        onClose={() => setDictOpen(false)}
        onToggleSave={handleToggleSaveDictWord}
      />

      {/* AI 設定彈窗 */}
      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onSave={handleSaveSettings}
        onClose={() => setSettingsOpen(false)}
      />

      {/* 自訂文章彈窗 */}
      <CustomArticleModal
        open={customModalOpen}
        defaultLevel={selectedLevel}
        onCreate={handleCreateCustomArticle}
        onClose={() => setCustomModalOpen(false)}
      />

      {/* AI 生成新文章彈窗 */}
      <GenerateArticleModal
        open={generateModalOpen}
        defaultLevel={selectedLevel}
        hasApiKey={Boolean(settings.geminiApiKey.trim())}
        isGenerating={isGeneratingArticle}
        error={generateError}
        onGenerate={handleGenerateAiArticle}
        onOpenSettings={() => setSettingsOpen(true)}
        onClose={() => setGenerateModalOpen(false)}
      />
    </div>
  );
}
