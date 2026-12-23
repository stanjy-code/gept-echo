import {
  Article,
  GeptLevel,
  GlossaryEntry,
  SpeakingAttempt,
  getLevelMeta,
} from '../types';
import { evaluateSpeechAlignment, normalizeToken } from './scoringService';

interface GeminiProblemWord {
  expectedWord: string;
  heardAs?: string;
  status: 'mispronounced' | 'missed';
  tipZh: string;
}

interface GeminiGradingResponse {
  transcript: string;
  overallScore: number;
  accuracyScore: number;
  completenessScore: number;
  fluencyScore: number;
  intonationScore: number;
  problemWords: GeminiProblemWord[];
  feedbackZh: string[];
}

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('無法讀取錄音音檔'));
    reader.readAsDataURL(blob);
  });
}

function cleanMimeType(raw?: string): string {
  if (!raw) return 'audio/webm';
  // Gemini inline_data 偏好標準基礎 MIME（去除 codecs 參數）
  return raw.split(';')[0].trim() || 'audio/webm';
}

const FALLBACK_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-3.0-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.0-flash',
];

export interface GeminiModelOption {
  id: string;
  displayName: string;
}

export async function listAvailableGeminiModels(
  apiKey: string
): Promise<GeminiModelOption[]> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) return [];

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
      trimmedKey
    )}`
  );
  if (!res.ok) return [];

  const data = (await res.json()) as {
    models?: Array<{
      name?: string;
      displayName?: string;
      supportedGenerationMethods?: string[];
    }>;
  };

  return (data.models ?? [])
    .filter(
      (m) =>
        m.name &&
        m.name.includes('gemini') &&
        !m.name.includes('embedding') &&
        !m.name.includes('imagen') &&
        !m.name.includes('veo') &&
        (m.supportedGenerationMethods ?? []).includes('generateContent')
    )
    .map((m) => ({
      id: (m.name || '').replace(/^models\//, ''),
      displayName: m.displayName || (m.name || '').replace(/^models\//, ''),
    }));
}

function rankModelId(id: string): number {
  const lower = id.toLowerCase();
  let score = 0;
  if (lower.includes('3.5')) score += 500;
  else if (lower.includes('3.0') || lower.includes('gemini-3')) score += 400;
  else if (lower.includes('2.5')) score += 300;
  else if (lower.includes('2.0')) score += 200;
  if (lower.includes('flash-lite')) score += 60;
  else if (lower.includes('flash')) score += 50;
  else if (lower.includes('pro')) score += 20;
  if (lower.includes('preview') || lower.includes('exp')) score -= 15;
  if (lower.includes('tts') || lower.includes('image') || lower.includes('thinking')) {
    score -= 200;
  }
  return score;
}

async function callGeminiWithAutoFallback(
  apiKey: string,
  preferredModel: string,
  payload: unknown
): Promise<{ rawText: string; usedModel: string }> {
  const trimmedKey = apiKey.trim();
  const initialModel =
    (preferredModel || 'gemini-3.5-flash-lite').replace(/^models\//, '').trim() ||
    'gemini-3.5-flash-lite';

  const invoke = async (modelId: string) => {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      modelId
    )}:generateContent?key=${encodeURIComponent(trimmedKey)}`;

    return fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  };

  let response = await invoke(initialModel);
  let usedModel = initialModel;

  // 若指定模型回傳 404（Google 更新或下架舊版模型），自動查詢帳號可用模型並無縫重試！
  if (response.status === 404) {
    const discovered = await listAvailableGeminiModels(trimmedKey).catch(() => []);
    const rankedDiscovered = discovered
      .map((m) => m.id)
      .sort((a, b) => rankModelId(b) - rankModelId(a));

    const candidates = Array.from(
      new Set([...FALLBACK_MODELS, ...rankedDiscovered])
    ).filter((id) => id !== initialModel);

    for (const candidate of candidates.slice(0, 6)) {
      const retryRes = await invoke(candidate);
      if (retryRes.ok) {
        response = retryRes;
        usedModel = candidate;
        break;
      }
      // 若非 404（例如金鑰錯誤 400/403 或額度上限 429），立刻回報該錯誤
      if (retryRes.status !== 404) {
        response = retryRes;
        usedModel = candidate;
        break;
      }
    }
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(
      `Gemini AI 請求失敗（HTTP ${response.status}，模型 ${usedModel}）：${
        errText.slice(0, 220) || '請檢查 API Key 或網路狀態'
      }`
    );
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  if (!rawText) {
    throw new Error('Gemini AI 未回傳內容，請稍後再試。');
  }
  return { rawText, usedModel };
}

export async function gradeAudioWithGemini(params: {
  apiKey: string;
  model: string;
  audioBlob: Blob;
  paragraphs: string[][];
  paragraphOffset: number;
  durationSec: number;
  level: GeptLevel;
  existingAttempt: SpeakingAttempt;
}): Promise<SpeakingAttempt> {
  const {
    apiKey,
    model,
    audioBlob,
    paragraphs,
    paragraphOffset,
    durationSec,
    level,
    existingAttempt,
  } = params;

  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error('請先在「AI 設定」中輸入 Gemini API Key。');
  }

  const base64Audio = await blobToBase64(audioBlob);
  const mimeType = cleanMimeType(audioBlob.type || existingAttempt.audioMimeType);
  const targetText = paragraphs.map((p) => p.join(' ')).join('\n\n');
  const levelInfo = getLevelMeta(level);

  const prompt = `你是一位專業的台灣全民英檢（GEPT ${levelInfo.labelZh} / ${levelInfo.cefr}）英語口說考官與發音教練。
請仔細聆聽這段使用者的英文跟讀錄音，並對照以下「目標朗讀文章」，給出精準、具體且鼓勵式的繁體中文（台灣慣用語）評分與指導。

【目標朗讀文章】：
${targetText}

請嚴格回傳 JSON 格式（不要包含 markdown code fence），結構如下：
{
  "transcript": "逐字忠實轉錄使用者實際唸出的英文內容（包含唸錯的字，不要自動幫使用者修成正確文章）",
  "overallScore": 0到100的整數,
  "accuracyScore": 0到100的整數（發音準確度與母音子音清晰度）,
  "completenessScore": 0到100的整數（文章朗讀完整度）,
  "fluencyScore": 0到100的整數（語速、停頓與連讀流暢度）,
  "intonationScore": 0到100的整數（重音與語調自然度）,
  "problemWords": [
    {
      "expectedWord": "文章中出問題的英文單字（單一字詞）",
      "heardAs": "你聽起來使用者唸成的發音或字詞（若漏唸可留空字串）",
      "status": "mispronounced 或 missed",
      "tipZh": "簡短具體的繁體中文發音修正建議（例如：重音應在第二音節、字尾 -ed 需發 /t/、th 需輕咬舌尖）"
    }
  ],
  "feedbackZh": [
    "針對整體表現、發音亮點、語調連讀與最優先改進項目的繁體中文建議（3 到 5 點）"
  ]
}`;

  const { rawText } = await callGeminiWithAutoFallback(
    trimmedKey,
    model || 'gemini-3.5-flash-lite',
    {
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: mimeType,
                data: base64Audio,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    }
  );

  let parsed: GeminiGradingResponse;
  try {
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    parsed = JSON.parse(cleaned) as GeminiGradingResponse;
  } catch {
    throw new Error('無法解析 Gemini AI 回傳的 JSON 結果。');
  }

  // 將 Gemini 的發音診斷逐字提示整合回文章對齊結果，精準標示問題單字
  const wordHints: Record<
    string,
    { heardAs?: string; status?: 'mispronounced' | 'missed'; note?: string }
  > = {};
  for (const pw of parsed.problemWords ?? []) {
    const norm = normalizeToken(pw.expectedWord).replace(/'s$/, 's').replace(/'/g, '');
    if (norm) {
      wordHints[norm] = {
        heardAs: pw.heardAs,
        status: pw.status,
        note: pw.tipZh,
      };
    }
  }

  const aligned = evaluateSpeechAlignment({
    paragraphs,
    paragraphOffset,
    transcript: parsed.transcript || existingAttempt.transcript,
    durationSec,
    level,
    wordHints,
  });

  const clamp = (v: unknown, fallback: number) => {
    const num = Number(v);
    if (!Number.isFinite(num)) return fallback;
    return Math.max(0, Math.min(100, Math.round(num)));
  };

  return {
    ...existingAttempt,
    transcript: (parsed.transcript || existingAttempt.transcript).trim(),
    overallScore: clamp(parsed.overallScore, aligned.overallScore),
    accuracyScore: clamp(parsed.accuracyScore, aligned.accuracyScore),
    completenessScore: clamp(parsed.completenessScore, aligned.completenessScore),
    fluencyScore: clamp(parsed.fluencyScore, aligned.fluencyScore),
    intonationScore: clamp(parsed.intonationScore, aligned.overallScore),
    wpm: aligned.wpm,
    wordEvaluations: aligned.wordEvaluations,
    feedbackZh:
      Array.isArray(parsed.feedbackZh) && parsed.feedbackZh.length > 0
        ? parsed.feedbackZh
        : aligned.feedbackZh,
    engine: 'gemini-ai',
  };
}

interface GeminiGeneratedArticlePayload {
  title: string;
  titleZh: string;
  category: string;
  paragraphs: string[][];
  glossary: Array<{
    word: string;
    phonetic: string;
    partOfSpeech: string;
    meaningZh: string;
    meaningEn: string;
  }>;
}

export async function generateGeptArticleWithGemini(params: {
  apiKey: string;
  model: string;
  level: GeptLevel;
  topic: string;
  existingTitles: string[];
}): Promise<Article> {
  const { apiKey, model, level, topic, existingTitles } = params;
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error('請先在「AI 設定」中輸入 Gemini API Key。');
  }

  const levelInfo = getLevelMeta(level);
  const levelGuide: Record<GeptLevel, string> = {
    intermediate:
      '台灣全民英檢中級（GEPT Intermediate / CEFR B1）：使用清晰自然的日常與職場英語（約 2,500–4,000 字彙難度），句型流暢易懂，適合跟讀練習。',
    'upper-intermediate':
      '台灣全民英檢中級進階（GEPT Intermediate+ / CEFR B1+ 銜接）：介於中級與中高級之間的過渡程度（約 3,500–5,000 字彙難度），適度加入實用的生活科技、跨文化或職場表達與片語。',
    'high-intermediate':
      '台灣全民英檢中高級（GEPT High-Intermediate / CEFR B2）：具深度的專欄評論文風（約 4,500–6,500 字彙難度），包含複合句型、轉折語與進階詞彙。',
  };

  const avoidList = existingTitles.slice(0, 20).join(' | ');
  const topicInstruction =
    topic.trim() && topic.trim() !== '隨機主題'
      ? `指定主題方向：「${topic.trim()}」`
      : '主題請自由挑選一個新鮮、貼近現代台灣與國際生活的有趣話題（避免與既有標題重複）。';

  const prompt = `你是一位資深的台灣全民英檢（GEPT）命題與英語教材編寫專家。
請撰寫一篇全新的英文聽說跟讀練習文章，要求如下：
- 程度標準：${levelGuide[level]}
- ${topicInstruction}
- 字數長度：嚴格控制在 230 到 265 個英文單字之間（約 1.8～2 分鐘朗讀長度）。
- 結構：固定分成 4 個段落，每段 2 到 3 個自然流暢的英文句子，單句長度適中（約 14–26 字），方便朗讀與逐句跟唸。
- 請避開與以下既有文章重複的主題：${avoidList || '（無）'}
- 請從文章中挑出 6 到 8 個該程度最有學習價值的關鍵單字，提供 IPA 音標、詞性、台灣繁體中文解釋與精簡英英釋義。

請嚴格回傳 JSON 格式（不要包含 markdown code fence），結構如下：
{
  "title": "自然吸睛的英文文章標題",
  "titleZh": "對應的繁體中文副標題（台灣慣用語）",
  "category": "4到6字的繁體中文分類標籤（例如：科技與生活、職場溝通）",
  "paragraphs": [
    ["第1段第1句。", "第1段第2句。", "第1段第3句。"],
    ["第2段第1句。", "第2段第2句。", "第2段第3句。"],
    ["第3段第1句。", "第3段第2句。", "第3段第3句。"],
    ["第4段第1句。", "第4段第2句。"]
  ],
  "glossary": [
    {
      "word": "文章中出現的單字（小寫原形或原文詞）",
      "phonetic": "/IPA音標/",
      "partOfSpeech": "n. 或 v. 或 adj. 或 adv.",
      "meaningZh": "自然精準的繁體中文釋義",
      "meaningEn": "Concise English definition."
    }
  ]
}`;

  const { rawText } = await callGeminiWithAutoFallback(
    trimmedKey,
    model || 'gemini-3.5-flash-lite',
    {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.85,
        responseMimeType: 'application/json',
      },
    }
  );

  let parsed: GeminiGeneratedArticlePayload;
  try {
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    parsed = JSON.parse(cleaned) as GeminiGeneratedArticlePayload;
  } catch {
    throw new Error('無法解析 Gemini 回傳的文章格式，請再試一次。');
  }

  const paragraphs = (parsed.paragraphs ?? [])
    .map((p) =>
      Array.isArray(p)
        ? p.map((s) => String(s).trim()).filter(Boolean)
        : []
    )
    .filter((p) => p.length > 0);

  if (paragraphs.length === 0) {
    throw new Error('生成的文章內容為空，請再試一次。');
  }

  const glossary: Record<string, GlossaryEntry> = {};
  for (const g of parsed.glossary ?? []) {
    const key = normalizeToken(g.word || '');
    if (!key) continue;
    glossary[key] = {
      word: g.word.trim(),
      phonetic: g.phonetic?.trim() || '',
      partOfSpeech: g.partOfSpeech?.trim() || '',
      meaningZh: g.meaningZh?.trim() || '',
      meaningEn: g.meaningEn?.trim() || '',
    };
  }

  const wordCount = paragraphs
    .flat()
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length;

  return {
    id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    level,
    title: parsed.title?.trim() || `GEPT ${levelInfo.labelEn} Practice Passage`,
    titleZh: parsed.titleZh?.trim() || 'AI 生成練習文章',
    category: parsed.category?.trim() || 'AI 生成',
    estimatedSeconds: Math.max(45, Math.round((wordCount / 145) * 60)),
    paragraphs,
    glossary,
    isCustom: true,
    isAiGenerated: true,
  };
}
