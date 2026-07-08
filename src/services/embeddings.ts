import { getInfoAsync } from 'expo-file-system/legacy';
import { initLlama, type LlamaContext } from 'llama.rn';

import { EMBED_MODEL } from '@/constants/model';
import { modelPath } from '@/services/model-download';

// Chat context-оос ТУСАД нь 2 дахь llama.rn context — embedding: true, mean pooling (E5).
let ctxPromise: Promise<LlamaContext> | null = null;

async function getEmbedContext(): Promise<LlamaContext> {
  if (!ctxPromise) {
    ctxPromise = verifyFileThenInit();
  }
  return ctxPromise;
}

// Debug: файл бүрэн татагдсан эсэхийг шалгаж лог хэвлэнэ. Хагас байвал тодорхой алдаа
// (RAM биш, download асуудал), эс бөгөөс "Failed to load model" төөрөгдүүлдэг.
async function verifyFileThenInit(): Promise<LlamaContext> {
  const path = modelPath(EMBED_MODEL.filename);
  const info = await getInfoAsync(path);
  const size = info.exists ? (info.size ?? 0) : 0;
  console.log(
    `[embed] file=${path} size=${size} expected~${EMBED_MODEL.approxBytes} (${
      ((size / EMBED_MODEL.approxBytes) * 100).toFixed(1)
    }%)`,
  );
  if (size < EMBED_MODEL.approxBytes * 0.99) {
    ctxPromise = null;
    throw new Error(
      `Embedding model файл бүрэн бус (${size} / ~${EMBED_MODEL.approxBytes} bytes). ` +
        'Дахин татна уу (RAG panel → Retry). / Model file incomplete, re-download.',
    );
  }

  return initLlama({
    model: path,
    embedding: true,
    pooling_type: 'mean',
    // 256 хангалттай: chunk ~700 тэмдэгт ≈ <200 token (+"passage:" prefix). RAM бага иднэ.
    n_ctx: 256,
  }).catch((e) => {
    ctxPromise = null;
    throw new Error(
      'Embedding model ачаалж чадсангүй. / Failed to load embedding model. [' +
        (e instanceof Error ? e.message : String(e)) +
        ']',
    );
  });
}

// L2-normalize → cosine similarity нь энгийн dot product болно (vector-store).
function normalize(v: number[]): Float32Array {
  let norm = 0;
  for (const x of v) norm += x * x;
  norm = Math.sqrt(norm) || 1;
  const out = new Float32Array(v.length);
  for (let i = 0; i < v.length; i++) out[i] = v[i] / norm;
  return out;
}

async function embed(text: string): Promise<Float32Array> {
  const ctx = await getEmbedContext();
  const { embedding } = await ctx.embedding(text);
  return normalize(embedding);
}

// E5 prefix ЗААВАЛ: документд "passage:", асуултад "query:". Орхивол retrieval доройтоно.
export const embedPassage = (t: string) => embed(`passage: ${t}`);
export const embedQuery = (t: string) => embed(`query: ${t}`);

export async function releaseEmbedModel(): Promise<void> {
  const p = ctxPromise;
  ctxPromise = null;
  const ctx = await p?.catch(() => null);
  await ctx?.release();
}
