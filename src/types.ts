export type GeptLevel = 'intermediate' | 'upper-intermediate' | 'high-intermediate';

export interface GeptLevelMeta {
  id: GeptLevel;
  labelZh: string;
  labelEn: string;
  cefr: string;
  targetWpm: [number, number];
  description: string;
  accentColor: string;
  badgeBg: string;
  badgeText: string;
}

export interface GlossaryEntry {
  word: string;
  phonetic: string;
  partOfSpeech: string;
  meaningZh: string;
  meaningEn: string;
  example?: string;
}

export interface Article {
  id: string;
  level: GeptLevel;
  title: string;
  titleZh: string;
  category: string;
  estimatedSeconds: number;
  paragraphs: string[][];
  glossary: Record<string, GlossaryEntry>;
  isCustom?: boolean;
  isAiGenerated?: boolean;
}

export type PlaybackSpeed = number;

export const SPEED_MIN = 0.6;
export const SPEED_MAX = 1.0;
export const SPEED_STEP = 0.05;
export const DEFAULT_SPEED = 1.0;

export function clampSpeed(val: number): number {
  const stepped = Math.round(val / SPEED_STEP) * SPEED_STEP;
  const fixed = Math.round(stepped * 100) / 100;
  return Math.max(SPEED_MIN, Math.min(SPEED_MAX, fixed));
}

export function formatSpeed(speed: number): string {
  const fixed = Math.round(speed * 100) / 100;
  return `${Math.round(fixed * 100) % 10 === 0 ? fixed.toFixed(1) : fixed.toFixed(2)}x`;
}

export interface DictionaryResult {
  word: string;
  normalizedWord: string;
  phonetic: string;
  audioUrl?: string;
  partOfSpeech: string;
  meaningZh: string;
  meaningEn: string;
  definitions: Array<{
    partOfSpeech: string;
    definition: string;
    example?: string;
  }>;
  source: 'glossary' | 'online' | 'fallback';
}

export interface SavedVocabItem {
  id: string;
  word: string;
  normalizedWord: string;
  phonetic: string;
  partOfSpeech: string;
  meaningZh: string;
  meaningEn: string;
  example?: string;
  contextSentence: string;
  articleId: string;
  articleTitle: string;
  level: GeptLevel;
  audioUrl?: string;
  savedAt: number;
  mastered: boolean;
}

export type WordDiffStatus = 'correct' | 'mispronounced' | 'missed' | 'extra';

export interface WordEvaluation {
  targetWord: string;
  displayWord: string;
  spokenWord?: string;
  status: WordDiffStatus;
  confidence?: number;
  note?: string;
  paragraphIndex: number;
  sentenceIndex: number;
}

export interface SpeakingAttempt {
  id: string;
  articleId: string;
  articleTitle: string;
  level: GeptLevel;
  scopeType: 'full' | 'paragraph';
  paragraphIndex?: number;
  targetText: string;
  transcript: string;
  createdAt: number;
  durationSec: number;
  wpm: number;
  overallScore: number;
  accuracyScore: number;
  completenessScore: number;
  fluencyScore: number;
  intonationScore?: number;
  wordEvaluations: WordEvaluation[];
  feedbackZh: string[];
  engine: 'browser-ai' | 'gemini-ai';
  hasAudio: boolean;
  audioMimeType?: string;
}

export type FontSizeStep = -2 | -1 | 0 | 1 | 2;

export const FONT_SIZE_OPTIONS: Record<
  FontSizeStep,
  { label: string; scale: number }
> = {
  '-2': { label: '極小', scale: 0.85 },
  '-1': { label: '小', scale: 0.92 },
  '0': { label: '標準', scale: 1.0 },
  '1': { label: '大', scale: 1.1 },
  '2': { label: '特大', scale: 1.22 },
};

export interface AppSettings {
  geminiApiKey: string;
  geminiModel: string;
  autoUseGemini: boolean;
  preferredVoiceUri: string;
  shadowingPauseMode: boolean;
  showZhHints: boolean;
  fontSizeStep: FontSizeStep;
}

export const GEPT_LEVEL_ORDER: GeptLevel[] = [
  'intermediate',
  'upper-intermediate',
  'high-intermediate',
];

export const GEPT_LEVELS: Record<GeptLevel, GeptLevelMeta> = {
  intermediate: {
    id: 'intermediate',
    labelZh: '中級',
    labelEn: 'Intermediate',
    cefr: 'CEFR B1',
    targetWpm: [115, 145],
    description: '內建 10 篇真人語音＋AI 無限生成｜日常職場、旅遊與生活話題',
    accentColor: '#0f766e',
    badgeBg: '#ccfbf1',
    badgeText: '#115e59',
  },
  'upper-intermediate': {
    id: 'upper-intermediate',
    labelZh: '中級進階',
    labelEn: 'Intermediate+',
    cefr: 'CEFR B1+ 銜接',
    targetWpm: [120, 150],
    description: '內建 10 篇真人語音＋AI 無限生成｜生活科技、跨文化溝通與實用知識',
    accentColor: '#0369a1',
    badgeBg: '#e0f2fe',
    badgeText: '#075985',
  },
  'high-intermediate': {
    id: 'high-intermediate',
    labelZh: '中高級',
    labelEn: 'High-Intermediate',
    cefr: 'CEFR B2',
    targetWpm: [125, 155],
    description: '內建 10 篇真人語音＋AI 無限生成｜科技趨勢、永續議題與社會觀察',
    accentColor: '#4338ca',
    badgeBg: '#e0e7ff',
    badgeText: '#3730a3',
  },
};

export function getLevelMeta(level: string): GeptLevelMeta {
  if (level in GEPT_LEVELS) {
    return GEPT_LEVELS[level as GeptLevel];
  }
  return GEPT_LEVELS['high-intermediate'];
}
