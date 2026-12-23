import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const articlesFiles = [
  path.join(rootDir, 'src', 'data', 'articles.ts'),
  path.join(rootDir, 'src', 'data', 'extraArticles.ts'),
];
const outAudioDir = path.join(rootDir, 'public', 'audio');
const outManifestPath = path.join(rootDir, 'src', 'data', 'audioManifest.ts');

fs.mkdirSync(outAudioDir, { recursive: true });

function loadExistingManifest() {
  if (!fs.existsSync(outManifestPath)) return {};
  try {
    const src = fs.readFileSync(outManifestPath, 'utf8');
    const idx = src.indexOf('= {');
    if (idx < 0) return {};
    const jsonStr = src.slice(idx + 2).replace(/;\s*$/, '');
    return JSON.parse(jsonStr);
  } catch {
    return {};
  }
}

function parseArticles() {
  const results = [];
  for (const filePath of articlesFiles) {
    if (!fs.existsSync(filePath)) continue;
    const src = fs.readFileSync(filePath, 'utf8');
    const regex = /id:\s*'([^']+)'[\s\S]*?paragraphs:\s*\[([\s\S]*?)\],\s*glossary:/g;
    let match;
    while ((match = regex.exec(src)) !== null) {
      const id = match[1];
      const paragraphsBlock = match[2];
      const sentences = [];
      const strRegex = /'((?:\\'|[^'])*)'/g;
      let sm;
      while ((sm = strRegex.exec(paragraphsBlock)) !== null) {
        sentences.push(sm[1].replace(/\\'/g, "'"));
      }
      results.push({ id, sentences });
    }
  }
  return results;
}

function getMp3DurationSec(buf) {
  let offset = 0;
  if (buf.length > 10 && buf.toString('ascii', 0, 3) === 'ID3') {
    const size =
      ((buf[6] & 0x7f) << 21) |
      ((buf[7] & 0x7f) << 14) |
      ((buf[8] & 0x7f) << 7) |
      (buf[9] & 0x7f);
    offset = 10 + size;
  }

  const bitratesV1L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
  const bitratesV2L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
  const sampleRatesV1 = [44100, 48000, 32000, 0];
  const sampleRatesV2 = [22050, 24000, 16000, 0];
  const sampleRatesV25 = [11025, 12000, 8000, 0];

  let totalSec = 0;
  while (offset + 4 <= buf.length) {
    if (buf[offset] !== 0xff || (buf[offset + 1] & 0xe0) !== 0xe0) {
      offset += 1;
      continue;
    }
    const versionBits = (buf[offset + 1] >> 3) & 0x03;
    const layerBits = (buf[offset + 1] >> 1) & 0x03;
    const bitrateIdx = (buf[offset + 2] >> 4) & 0x0f;
    const srIdx = (buf[offset + 2] >> 2) & 0x03;
    const padding = (buf[offset + 2] >> 1) & 0x01;

    if (layerBits !== 1 || bitrateIdx === 0 || bitrateIdx === 15 || srIdx === 3) {
      offset += 1;
      continue;
    }

    const isV1 = versionBits === 3;
    const isV2 = versionBits === 2;
    const isV25 = versionBits === 0;
    if (!isV1 && !isV2 && !isV25) {
      offset += 1;
      continue;
    }

    const bitrate = (isV1 ? bitratesV1L3[bitrateIdx] : bitratesV2L3[bitrateIdx]) * 1000;
    const sampleRate = isV1
      ? sampleRatesV1[srIdx]
      : isV2
      ? sampleRatesV2[srIdx]
      : sampleRatesV25[srIdx];
    const samplesPerFrame = isV1 ? 1152 : 576;
    const frameLength = Math.floor((samplesPerFrame / 8) * (bitrate / sampleRate) + padding);

    if (frameLength <= 4 || offset + frameLength > buf.length) break;
    totalSec += samplesPerFrame / sampleRate;
    offset += frameLength;
  }

  return totalSec > 0 ? totalSec : buf.length / 6000;
}

async function synthesizeSentence(tts, text) {
  const { audioStream } = tts.toStream(text);
  const chunks = [];
  for await (const chunk of audioStream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

async function main() {
  const articles = parseArticles();
  const existing = loadExistingManifest();
  console.log(`Found ${articles.length} articles in catalog.`);

  const manifest = {};
  const toGenerate = [];

  for (const article of articles) {
    const outFile = path.join(outAudioDir, `${article.id}.mp3`);
    if (
      fs.existsSync(outFile) &&
      existing[article.id] &&
      existing[article.id].sentences?.length === article.sentences.length
    ) {
      manifest[article.id] = existing[article.id];
      console.log(`  ↺ Reuse existing ${article.id}.mp3`);
    } else {
      toGenerate.push(article);
    }
  }

  if (toGenerate.length > 0) {
    const tts = new MsEdgeTTS();
    await tts.setMetadata(
      'en-US-AriaNeural',
      OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
    );

    for (const article of toGenerate) {
      const outFile = path.join(outAudioDir, `${article.id}.mp3`);
      console.log(`Generating ${article.id} (${article.sentences.length} sentences)...`);

      const buffers = [];
      const timings = [];
      let cursor = 0;

      for (let i = 0; i < article.sentences.length; i++) {
        const sentence = article.sentences[i];
        let buf;
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            buf = await synthesizeSentence(tts, sentence);
            if (buf.length > 500) break;
          } catch (err) {
            if (attempt === 3) throw err;
            await new Promise((r) => setTimeout(r, 400 * attempt));
          }
        }
        const dur = getMp3DurationSec(buf);
        const startSec = Number(cursor.toFixed(3));
        cursor += dur;
        const endSec = Number(cursor.toFixed(3));
        timings.push({ startSec, endSec });
        buffers.push(buf);
      }

      const fullMp3 = Buffer.concat(buffers);
      fs.writeFileSync(outFile, fullMp3);
      const totalSec = Number(cursor.toFixed(2));
      manifest[article.id] = {
        src: `audio/${article.id}.mp3`,
        voiceLabel: 'Aria Neural (en-US 真人自然音檔)',
        totalSec,
        sentences: timings,
      };
      console.log(
        `  ✓ ${article.id}.mp3 (${(fullMp3.length / 1024).toFixed(0)} KB, ${totalSec}s)`
      );
    }

    tts.close();
  }

  const tsContent = `// 自動產生：全民英檢精選文章真人神經網路語音 MP3 與逐句精準時間軸
export interface SentenceTiming {
  startSec: number;
  endSec: number;
}

export interface ArticleAudioAsset {
  src: string;
  voiceLabel: string;
  totalSec: number;
  sentences: SentenceTiming[];
}

export const ARTICLE_AUDIO_MANIFEST: Record<string, ArticleAudioAsset> = ${JSON.stringify(
    manifest,
    null,
    2
  )};
`;

  fs.writeFileSync(outManifestPath, tsContent, 'utf8');
  console.log(`\nManifest written to ${outManifestPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
