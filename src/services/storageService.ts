import { AppSettings, Article, SavedVocabItem } from '../types';

const VOCAB_KEY = 'gept_echo_vocab_v1';
const SETTINGS_KEY = 'gept_echo_settings_v1';
const CUSTOM_ARTICLES_KEY = 'gept_echo_custom_articles_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  geminiApiKey: '',
  geminiModel: 'gemini-3.5-flash-lite',
  autoUseGemini: true,
  preferredVoiceUri: '',
  shadowingPauseMode: false,
  showZhHints: true,
  fontSizeStep: 0,
};

export function loadVocabList(): SavedVocabItem[] {
  try {
    const raw = localStorage.getItem(VOCAB_KEY);
    return raw ? (JSON.parse(raw) as SavedVocabItem[]) : [];
  } catch {
    return [];
  }
}

export function saveVocabList(items: SavedVocabItem[]): void {
  try {
    localStorage.setItem(VOCAB_KEY, JSON.stringify(items));
  } catch {
    // 忽略儲存限制
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings> & { audioVersion?: number };
    // 升級至內建真人 MP3 引擎時，將舊版系統語音偏好重設為預設真人音檔
    const migratedVoice =
      parsed.audioVersion === 2 ? parsed.preferredVoiceUri ?? '' : '';
    // 自動升級舊版已對新用戶停用的 gemini-2.5-flash / pro 模型至 gemini-3.5-flash-lite
    const migratedModel =
      !parsed.geminiModel ||
      parsed.geminiModel === 'gemini-2.5-flash' ||
      parsed.geminiModel === 'gemini-2.5-pro'
        ? 'gemini-3.5-flash-lite'
        : parsed.geminiModel;
    const merged: AppSettings = {
      ...DEFAULT_SETTINGS,
      ...parsed,
      geminiModel: migratedModel,
      preferredVoiceUri: migratedVoice,
    };
    if (parsed.audioVersion !== 2 || migratedModel !== parsed.geminiModel) {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ ...merged, audioVersion: 2 })
      );
    }
    return merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ ...settings, audioVersion: 2 })
    );
  } catch {
    // 忽略儲存限制
  }
}

export function loadCustomArticles(): Article[] {
  try {
    const raw = localStorage.getItem(CUSTOM_ARTICLES_KEY);
    return raw ? (JSON.parse(raw) as Article[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomArticles(articles: Article[]): void {
  try {
    localStorage.setItem(CUSTOM_ARTICLES_KEY, JSON.stringify(articles));
  } catch {
    // 忽略儲存限制
  }
}

export function exportVocabCsv(items: SavedVocabItem[]): void {
  const headers = [
    '單字',
    '音標',
    '詞性',
    '中文解釋',
    '英文釋義',
    '文章例句',
    '來源文章',
    'GEPT 程度',
    '精熟狀態',
    '加入時間',
  ];

  const escapeCsv = (val: string) => {
    const safe = val.replace(/"/g, '""');
    return `"${safe}"`;
  };

  const rows = items.map((item) => [
    item.word,
    item.phonetic,
    item.partOfSpeech,
    item.meaningZh,
    item.meaningEn,
    item.contextSentence,
    item.articleTitle,
    item.level,
    item.mastered ? '已精熟' : '學習中',
    new Date(item.savedAt).toLocaleString('zh-TW'),
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows].map((row) => row.map((c) => escapeCsv(String(c ?? ''))).join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `gept-echo-vocab-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
