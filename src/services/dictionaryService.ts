import { DictionaryResult, GlossaryEntry } from '../types';

const CACHE_KEY = 'gept_echo_dict_cache_v1';

interface FreeDictEntry {
  word: string;
  phonetic?: string;
  phonetics?: Array<{ text?: string; audio?: string }>;
  meanings?: Array<{
    partOfSpeech?: string;
    definitions?: Array<{ definition: string; example?: string }>;
  }>;
}

export function normalizeLookupText(raw: string): string {
  return raw
    .replace(/[“”"‘’`()[\]{}.,!?;:—–]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function getCandidateLemmas(word: string): string[] {
  const candidates = [word];
  if (word.includes(' ')) return candidates;

  if (word.endsWith('ies') && word.length > 4) {
    candidates.push(word.slice(0, -3) + 'y');
  }
  if (word.endsWith('es') && word.length > 4) {
    candidates.push(word.slice(0, -2));
    candidates.push(word.slice(0, -1));
  } else if (word.endsWith('s') && word.length > 3 && !word.endsWith('ss')) {
    candidates.push(word.slice(0, -1));
  }
  if (word.endsWith('ied') && word.length > 4) {
    candidates.push(word.slice(0, -3) + 'y');
  }
  if (word.endsWith('ed') && word.length > 4) {
    candidates.push(word.slice(0, -2));
    candidates.push(word.slice(0, -1));
  }
  if (word.endsWith('ing') && word.length > 5) {
    candidates.push(word.slice(0, -3));
    candidates.push(word.slice(0, -3) + 'e');
  }
  return Array.from(new Set(candidates));
}

function readCache(): Record<string, DictionaryResult> {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, DictionaryResult>) : {};
  } catch {
    return {};
  }
}

function writeCache(key: string, val: DictionaryResult) {
  try {
    const cache = readCache();
    const keys = Object.keys(cache);
    if (keys.length > 250) {
      delete cache[keys[0]];
    }
    cache[key] = val;
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // 忽略儲存空間不足
  }
}

async function fetchWithTimeout(url: string, ms: number): Promise<Response> {
  const controller = new AbortController();
  const id = window.setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    window.clearTimeout(id);
  }
}

async function fetchZhTranslation(text: string): Promise<string> {
  try {
    const res = await fetchWithTimeout(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|zh-TW`,
      4500
    );
    if (!res.ok) return '';
    const data = (await res.json()) as {
      responseData?: { translatedText?: string };
    };
    const translated = data.responseData?.translatedText?.trim() ?? '';
    if (!translated || translated.toLowerCase() === text.toLowerCase()) {
      return '';
    }
    if (translated.toUpperCase().includes('MYMEMORY WARNING')) {
      return '';
    }
    return translated;
  } catch {
    return '';
  }
}

async function fetchFreeDictionary(word: string): Promise<FreeDictEntry | null> {
  const candidates = getCandidateLemmas(word);
  for (const cand of candidates) {
    try {
      const res = await fetchWithTimeout(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cand)}`,
        4500
      );
      if (res.ok) {
        const list = (await res.json()) as FreeDictEntry[];
        if (Array.isArray(list) && list.length > 0) {
          return list[0];
        }
      }
    } catch {
      return null;
    }
  }
  return null;
}

export async function lookupWord(
  rawSelection: string,
  articleGlossary?: Record<string, GlossaryEntry>
): Promise<DictionaryResult> {
  const normalized = normalizeLookupText(rawSelection);
  if (!normalized) {
    throw new Error('請選取有效的英文單字或片語。');
  }

  // 1. 先比對文章內建的繁中精選字彙表（即時、離線可用）
  const candidates = getCandidateLemmas(normalized);
  let glossaryHit: GlossaryEntry | undefined;
  if (articleGlossary) {
    for (const c of candidates) {
      if (articleGlossary[c]) {
        glossaryHit = articleGlossary[c];
        break;
      }
    }
  }

  const cache = readCache();
  if (cache[normalized] && (!glossaryHit || cache[normalized].meaningZh)) {
    return cache[normalized];
  }

  const isPhrase = normalized.includes(' ');

  // 2. 平行查詢線上英文詞典（僅限單字）與繁中翻譯（若無 glossary）
  const [dictEntry, translatedZh] = await Promise.all([
    isPhrase ? Promise.resolve(null) : fetchFreeDictionary(normalized),
    glossaryHit ? Promise.resolve(glossaryHit.meaningZh) : fetchZhTranslation(normalized),
  ]);

  let phonetic = glossaryHit?.phonetic ?? '';
  let audioUrl: string | undefined;
  const definitions: DictionaryResult['definitions'] = [];

  if (dictEntry) {
    if (!phonetic) {
      phonetic =
        dictEntry.phonetic ||
        dictEntry.phonetics?.find((p) => p.text)?.text ||
        '';
    }
    const rawAudio = dictEntry.phonetics?.find((p) => p.audio)?.audio;
    if (rawAudio) {
      audioUrl = rawAudio.startsWith('//') ? `https:${rawAudio}` : rawAudio;
    }

    for (const meaning of dictEntry.meanings ?? []) {
      const pos = meaning.partOfSpeech ?? '';
      for (const def of (meaning.definitions ?? []).slice(0, 2)) {
        definitions.push({
          partOfSpeech: pos,
          definition: def.definition,
          example: def.example,
        });
      }
    }
  }

  const partOfSpeech =
    glossaryHit?.partOfSpeech ||
    definitions[0]?.partOfSpeech ||
    (isPhrase ? 'phrase' : 'word');

  const meaningEn =
    glossaryHit?.meaningEn ||
    definitions[0]?.definition ||
    (isPhrase
      ? 'Selected English phrase from the reading passage.'
      : 'No English definition found online. You can still save this word to your vocabulary list.');

  const meaningZh =
    glossaryHit?.meaningZh ||
    translatedZh ||
    (definitions.length > 0 ? '（請參考下方英英釋義）' : '（暫無法取得中文翻譯，可稍後重試或先加入生字表）');

  if (glossaryHit && definitions.length === 0) {
    definitions.push({
      partOfSpeech: glossaryHit.partOfSpeech,
      definition: glossaryHit.meaningEn,
      example: glossaryHit.example,
    });
  }

  const result: DictionaryResult = {
    word: glossaryHit?.word || dictEntry?.word || rawSelection.trim(),
    normalizedWord: normalized,
    phonetic,
    audioUrl,
    partOfSpeech,
    meaningZh,
    meaningEn,
    definitions: definitions.slice(0, 4),
    source: glossaryHit ? 'glossary' : dictEntry || translatedZh ? 'online' : 'fallback',
  };

  if (result.source !== 'fallback') {
    writeCache(normalized, result);
  }
  return result;
}
