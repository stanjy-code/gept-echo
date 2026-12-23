import {
  GeptLevel,
  SpeakingAttempt,
  WordEvaluation,
  getLevelMeta,
} from '../types';

interface TargetToken {
  displayWord: string;
  normalized: string;
  paragraphIndex: number;
  sentenceIndex: number;
}

const NUMBER_MAP: Record<string, string> = {
  '0': 'zero',
  '1': 'one',
  '2': 'two',
  '3': 'three',
  '4': 'four',
  '5': 'five',
  '6': 'six',
  '7': 'seven',
  '8': 'eight',
  '9': 'nine',
  '10': 'ten',
  '11': 'eleven',
  '12': 'twelve',
  '15': 'fifteen',
  '20': 'twenty',
  '30': 'thirty',
  '40': 'forty',
  '45': 'forty five',
  '50': 'fifty',
  '60': 'sixty',
  '100': 'hundred',
};

const CONTRACTION_MAP: Record<string, string> = {
  "don't": 'do not',
  "doesn't": 'does not',
  "didn't": 'did not',
  "can't": 'cannot',
  "couldn't": 'could not',
  "won't": 'will not',
  "wouldn't": 'would not',
  "shouldn't": 'should not',
  "isn't": 'is not',
  "aren't": 'are not',
  "wasn't": 'was not',
  "weren't": 'were not',
  "haven't": 'have not',
  "hasn't": 'has not',
  "it's": 'it is',
  "that's": 'that is',
  "there's": 'there is',
  "they're": 'they are',
  "we're": 'we are',
  "you're": 'you are',
  "i'm": 'i am',
  "i've": 'i have',
  "we've": 'we have',
  "they've": 'they have',
};

export function normalizeToken(word: string): string {
  const cleaned = word
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');
  if (NUMBER_MAP[cleaned]) return NUMBER_MAP[cleaned];
  return cleaned;
}

function expandSpokenWords(transcript: string): string[] {
  const rawTokens = transcript
    .replace(/[—–-]/g, ' ')
    .replace(/[’‘`]/g, "'")
    .split(/\s+/)
    .filter(Boolean);

  const out: string[] = [];
  for (const raw of rawTokens) {
    const clean = raw.toLowerCase().replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, '');
    if (!clean) continue;
    if (CONTRACTION_MAP[clean]) {
      out.push(...CONTRACTION_MAP[clean].split(' '));
    } else if (NUMBER_MAP[clean]) {
      out.push(...NUMBER_MAP[clean].split(' '));
    } else {
      const noApostrophe = clean.replace(/'s$/, 's').replace(/'/g, '');
      if (noApostrophe) out.push(noApostrophe);
    }
  }
  return out;
}

function tokenizeParagraphs(
  paragraphs: string[][],
  paragraphOffset: number
): TargetToken[] {
  const tokens: TargetToken[] = [];
  paragraphs.forEach((sentences, pIdx) => {
    sentences.forEach((sentence, sIdx) => {
      // 連字號詞（如 twenty-minute, high-rise）拆成單獨詞元以對應語音辨識結果
      const rawWords = sentence
        .replace(/[—–]/g, ' ')
        .split(/\s+/)
        .filter(Boolean);

      for (const rw of rawWords) {
        if (rw.includes('-') && !rw.startsWith('-') && !rw.endsWith('-')) {
          const parts = rw.split('-').filter(Boolean);
          parts.forEach((part, idx) => {
            const norm = normalizeToken(part).replace(/'s$/, 's').replace(/'/g, '');
            if (norm) {
              tokens.push({
                displayWord: idx < parts.length - 1 ? `${part}-` : part,
                normalized: norm,
                paragraphIndex: pIdx + paragraphOffset,
                sentenceIndex: sIdx,
              });
            }
          });
        } else {
          const norm = normalizeToken(rw).replace(/'s$/, 's').replace(/'/g, '');
          if (norm) {
            tokens.push({
              displayWord: rw,
              normalized: norm,
              paragraphIndex: pIdx + paragraphOffset,
              sentenceIndex: sIdx,
            });
          }
        }
      }
    });
  });
  return tokens;
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) dp[j] = j;

  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

/**
 * 簡化音素骨架碼：用來判斷兩字是否為發音近似（如 thought/fought、work/walk）
 */
function phoneticCode(word: string): string {
  if (!word) return '';
  let s = word
    .toLowerCase()
    .replace(/[^a-z]/g, '')
    .replace(/ph/g, 'f')
    .replace(/ck/g, 'k')
    .replace(/qu/g, 'kw')
    .replace(/ch|sh|th/g, 's')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/c/g, 'k')
    .replace(/z/g, 's')
    .replace(/v/g, 'f')
    .replace(/w/g, 'v')
    .replace(/[aeiouy]+/g, 'a');
  s = s.replace(/(.)\1+/g, '$1');
  return s;
}

function wordSimilarity(ref: string, spoken: string): number {
  if (ref === spoken) return 1;
  // 忽略美英拼字差異（如 color/colour, organize/organise）
  if (ref.replace(/ou/g, 'o') === spoken.replace(/ou/g, 'o')) return 1;
  if (ref.replace(/ise$/g, 'ize') === spoken.replace(/ise$/g, 'ize')) return 1;

  const maxLen = Math.max(ref.length, spoken.length);
  if (maxLen === 0) return 0;
  const editSim = 1 - levenshtein(ref, spoken) / maxLen;
  const pRef = phoneticCode(ref);
  const pSpoken = phoneticCode(spoken);
  const pMax = Math.max(pRef.length, pSpoken.length, 1);
  const phoneticSim = 1 - levenshtein(pRef, pSpoken) / pMax;

  return editSim * 0.55 + phoneticSim * 0.45;
}

export interface AlignmentScoringResult {
  overallScore: number;
  accuracyScore: number;
  completenessScore: number;
  fluencyScore: number;
  wpm: number;
  wordEvaluations: WordEvaluation[];
  feedbackZh: string[];
}

export function evaluateSpeechAlignment(params: {
  paragraphs: string[][];
  paragraphOffset?: number;
  transcript: string;
  durationSec: number;
  level: GeptLevel;
  wordHints?: Record<string, { heardAs?: string; status?: 'mispronounced' | 'missed'; note?: string }>;
}): AlignmentScoringResult {
  const {
    paragraphs,
    paragraphOffset = 0,
    transcript,
    durationSec,
    level,
    wordHints,
  } = params;

  const refTokens = tokenizeParagraphs(paragraphs, paragraphOffset);
  const spokenTokens = expandSpokenWords(transcript);

  const m = refTokens.length;
  const n = spokenTokens.length;

  // 若完全沒有辨識到任何英文單字
  if (m === 0) {
    return {
      overallScore: 0,
      accuracyScore: 0,
      completenessScore: 0,
      fluencyScore: 0,
      wpm: 0,
      wordEvaluations: [],
      feedbackZh: ['目前文章內容為空，無法評分。'],
    };
  }

  if (n === 0) {
    return {
      overallScore: 0,
      accuracyScore: 0,
      completenessScore: 0,
      fluencyScore: 0,
      wpm: 0,
      wordEvaluations: refTokens.map((t) => ({
        targetWord: t.normalized,
        displayWord: t.displayWord,
        status: 'missed',
        paragraphIndex: t.paragraphIndex,
        sentenceIndex: t.sentenceIndex,
        note: '未偵測到此單字發音',
      })),
      feedbackZh: [
        '系統未偵測到清楚的英語語音內容，請確認麥克風權限已開啟並靠近麥克風朗讀。',
        '若您使用手機 Safari，也可在「AI 設定」中填入 Gemini API Key，直接針對錄音檔進行雲端 AI 聽力評測。',
      ],
    };
  }

  // Needleman-Wunsch 全域動態規劃序列對齊
  const GAP_PENALTY = -1.1;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );
  const bt: Uint8Array[] = Array.from({ length: m + 1 }, () =>
    new Uint8Array(n + 1)
  );
  // bt: 1 = diag (match/sub), 2 = up (missed ref), 3 = left (extra spoken)

  for (let i = 1; i <= m; i++) {
    dp[i][0] = i * GAP_PENALTY;
    bt[i][0] = 2;
  }
  for (let j = 1; j <= n; j++) {
    dp[0][j] = j * GAP_PENALTY;
    bt[0][j] = 3;
  }

  for (let i = 1; i <= m; i++) {
    const refWord = refTokens[i - 1].normalized;
    for (let j = 1; j <= n; j++) {
      const spkWord = spokenTokens[j - 1];
      const sim = wordSimilarity(refWord, spkWord);
      let diagScore: number;
      if (sim >= 0.99) {
        diagScore = 2.4;
      } else if (sim >= 0.52) {
        diagScore = 0.2 + sim * 1.4;
      } else {
        diagScore = -1.6;
      }

      const candDiag = dp[i - 1][j - 1] + diagScore;
      const candUp = dp[i - 1][j] + GAP_PENALTY;
      const candLeft = dp[i][j - 1] + GAP_PENALTY;

      if (candDiag >= candUp && candDiag >= candLeft) {
        dp[i][j] = candDiag;
        bt[i][j] = 1;
      } else if (candUp >= candLeft) {
        dp[i][j] = candUp;
        bt[i][j] = 2;
      } else {
        dp[i][j] = candLeft;
        bt[i][j] = 3;
      }
    }
  }

  // 回溯產生逐字評估結果
  const evaluations: WordEvaluation[] = [];
  let i = m;
  let j = n;
  let correctCount = 0;
  let mispronouncedCount = 0;
  let missedCount = 0;
  let extraCount = 0;
  let similaritySum = 0;

  while (i > 0 || j > 0) {
    const dir = i > 0 && j > 0 ? bt[i][j] : i > 0 ? 2 : 3;
    if (dir === 1) {
      const ref = refTokens[i - 1];
      const spk = spokenTokens[j - 1];
      const sim = wordSimilarity(ref.normalized, spk);
      const hint = wordHints?.[ref.normalized];

      if (sim >= 0.99 && (!hint || hint.status !== 'mispronounced')) {
        correctCount += 1;
        similaritySum += 1;
        evaluations.push({
          targetWord: ref.normalized,
          displayWord: ref.displayWord,
          spokenWord: spk,
          status: 'correct',
          confidence: 1,
          paragraphIndex: ref.paragraphIndex,
          sentenceIndex: ref.sentenceIndex,
        });
      } else if (sim >= 0.45 || hint?.status === 'mispronounced') {
        mispronouncedCount += 1;
        similaritySum += Math.max(0.35, sim * 0.7);
        evaluations.push({
          targetWord: ref.normalized,
          displayWord: ref.displayWord,
          spokenWord: hint?.heardAs || spk,
          status: 'mispronounced',
          confidence: sim,
          note:
            hint?.note ||
            `辨識為「${spk}」，建議留意此字的母音、子音或重音發音。`,
          paragraphIndex: ref.paragraphIndex,
          sentenceIndex: ref.sentenceIndex,
        });
      } else {
        // 相似度過低：視為發音偏差嚴重或唸錯字
        mispronouncedCount += 1;
        similaritySum += 0.2;
        evaluations.push({
          targetWord: ref.normalized,
          displayWord: ref.displayWord,
          spokenWord: spk,
          status: 'mispronounced',
          confidence: sim,
          note: `系統聽到「${spk}」，與目標單字差異較大，建議點擊聆聽正確發音。`,
          paragraphIndex: ref.paragraphIndex,
          sentenceIndex: ref.sentenceIndex,
        });
      }
      i -= 1;
      j -= 1;
    } else if (dir === 2) {
      const ref = refTokens[i - 1];
      const hint = wordHints?.[ref.normalized];
      missedCount += 1;
      evaluations.push({
        targetWord: ref.normalized,
        displayWord: ref.displayWord,
        status: 'missed',
        note: hint?.note || '此單字未唸出或音量過小未被辨識。',
        paragraphIndex: ref.paragraphIndex,
        sentenceIndex: ref.sentenceIndex,
      });
      i -= 1;
    } else {
      // 多唸的字（記錄為 extra，掛在附近句子）
      const spk = spokenTokens[j - 1];
      const anchor = refTokens[Math.min(i, m - 1)];
      extraCount += 1;
      evaluations.push({
        targetWord: '',
        displayWord: spk,
        spokenWord: spk,
        status: 'extra',
        note: `多唸或重複了「${spk}」`,
        paragraphIndex: anchor.paragraphIndex,
        sentenceIndex: anchor.sentenceIndex,
      });
      j -= 1;
    }
  }

  evaluations.reverse();

  // 計算分數
  const attemptedRef = correctCount + mispronouncedCount;
  const completenessScore = Math.round((attemptedRef / m) * 100);
  const accuracyBase =
    attemptedRef > 0 ? (similaritySum / attemptedRef) * 100 : 0;
  // 若多唸過多贅字，微幅扣準確度
  const extraPenalty = Math.min(12, Math.max(0, extraCount - Math.ceil(m * 0.04)) * 1.5);
  const accuracyScore = Math.max(
    0,
    Math.min(100, Math.round(accuracyBase - extraPenalty))
  );

  const effectiveMinutes = Math.max(durationSec, 2) / 60;
  const wpm = Math.round(n / effectiveMinutes);
  const levelMeta = getLevelMeta(level);
  const [minWpm, maxWpm] = levelMeta.targetWpm;

  let paceScore = 100;
  if (wpm < minWpm) {
    const deficit = minWpm - wpm;
    paceScore = Math.max(40, Math.round(100 - deficit * 0.95));
  } else if (wpm > maxWpm) {
    const excess = wpm - maxWpm;
    paceScore = Math.max(55, Math.round(100 - excess * 0.75));
  }

  // 流暢度結合語速與完整度（避免只唸 3 個字語速剛好就拿 100 分）
  const fluencyScore = Math.max(
    0,
    Math.min(100, Math.round(paceScore * 0.65 + completenessScore * 0.35))
  );

  const overallScore = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        accuracyScore * 0.45 + completenessScore * 0.3 + fluencyScore * 0.25
      )
    )
  );

  // 產生繁體中文 AI 講評建議
  const feedbackZh: string[] = [];

  if (overallScore >= 88) {
    feedbackZh.push(
      `整體表現非常出色（${overallScore} 分）！發音清晰且節奏穩定，已達到全民英檢${levelMeta.labelZh}口說的理想水準。`
    );
  } else if (overallScore >= 72) {
    feedbackZh.push(
      `表現相當不錯（${overallScore} 分）！大部分句子都能順利掌握，針對下方標記的單字多練幾次就能大幅突破。`
    );
  } else if (overallScore >= 50) {
    feedbackZh.push(
      `已順利完成跟讀練習（${overallScore} 分）。建議先將播放速度調至 0.8x 逐句跟唸熟悉斷句後，再重新錄音挑戰。`
    );
  } else {
    feedbackZh.push(
      `本次辨識完成度偏低（${overallScore} 分）。建議先切換「單段練習」並搭配 0.6x～0.8x 語速逐句跟唸，再分段錄音會更有成就感！`
    );
  }

  const mispronouncedWords = Array.from(
    new Set(
      evaluations
        .filter((e) => e.status === 'mispronounced')
        .map((e) => e.displayWord.replace(/[.,!?;:]/g, ''))
    )
  ).slice(0, 6);

  if (mispronouncedWords.length > 0) {
    feedbackZh.push(
      `發音偏差重點字（共 ${mispronouncedCount} 處）：${mispronouncedWords.join('、')}。點擊下方橘色標記即可聽正確發音並加入生字表。`
    );
  }

  const missedWords = Array.from(
    new Set(
      evaluations
        .filter((e) => e.status === 'missed')
        .map((e) => e.displayWord.replace(/[.,!?;:]/g, ''))
    )
  ).slice(0, 6);

  if (missedCount > 0) {
    feedbackZh.push(
      `漏唸或辨識不清（共 ${missedCount} 字）：例如 ${missedWords.join('、')}。朗讀時請特別留意虛詞與字尾子音（如 -s、-ed）的清晰度。`
    );
  }

  if (wpm < minWpm - 10) {
    feedbackZh.push(
      `目前語速約 ${wpm} 字/分，略低於${levelMeta.labelZh}建議語速（${minWpm}–${maxWpm} 字/分），可多練習意群連讀來減少字與字之間的停頓。`
    );
  } else if (wpm > maxWpm + 12) {
    feedbackZh.push(
      `目前語速約 ${wpm} 字/分，稍偏快（建議 ${minWpm}–${maxWpm} 字/分），稍微放慢速度能讓重音與尾音更飽滿清楚。`
    );
  } else {
    feedbackZh.push(
      `語速約 ${wpm} 字/分，落在${levelMeta.labelZh}最自然的節奏區間（${minWpm}–${maxWpm} 字/分）！`
    );
  }

  return {
    overallScore,
    accuracyScore,
    completenessScore,
    fluencyScore,
    wpm,
    wordEvaluations: evaluations,
    feedbackZh,
  };
}

export function buildAttemptObject(params: {
  articleId: string;
  articleTitle: string;
  level: GeptLevel;
  scopeType: 'full' | 'paragraph';
  paragraphIndex?: number;
  paragraphs: string[][];
  transcript: string;
  durationSec: number;
  hasAudio: boolean;
  audioMimeType?: string;
}): SpeakingAttempt {
  const scoring = evaluateSpeechAlignment({
    paragraphs: params.paragraphs,
    paragraphOffset: params.scopeType === 'paragraph' ? params.paragraphIndex ?? 0 : 0,
    transcript: params.transcript,
    durationSec: params.durationSec,
    level: params.level,
  });

  return {
    id: `attempt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    articleId: params.articleId,
    articleTitle: params.articleTitle,
    level: params.level,
    scopeType: params.scopeType,
    paragraphIndex: params.paragraphIndex,
    targetText: params.paragraphs.map((p) => p.join(' ')).join('\n\n'),
    transcript: params.transcript.trim(),
    createdAt: Date.now(),
    durationSec: params.durationSec,
    wpm: scoring.wpm,
    overallScore: scoring.overallScore,
    accuracyScore: scoring.accuracyScore,
    completenessScore: scoring.completenessScore,
    fluencyScore: scoring.fluencyScore,
    wordEvaluations: scoring.wordEvaluations,
    feedbackZh: scoring.feedbackZh,
    engine: 'browser-ai',
    hasAudio: params.hasAudio,
    audioMimeType: params.audioMimeType,
  };
}
