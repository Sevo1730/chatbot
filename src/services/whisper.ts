import { getInfoAsync } from 'expo-file-system/legacy';
import { initWhisper, type WhisperContext } from 'whisper.rn';

import { WHISPER_MODEL } from '@/constants/model';
import { releaseEmbedModel } from '@/services/embeddings';
import { releaseLocalModel } from '@/services/llama';
import { modelPath } from '@/services/model-download';

let ctxPromise: Promise<WhisperContext> | null = null;

async function getWhisper(): Promise<WhisperContext> {
  if (!ctxPromise) ctxPromise = verifyFileThenInit();
  return ctxPromise;
}

async function verifyFileThenInit(): Promise<WhisperContext> {
  const path = modelPath(WHISPER_MODEL.filename);
  const info = await getInfoAsync(path);
  const size = info.exists ? (info.size ?? 0) : 0;
  console.log(`[whisper] file=${path} size=${size} expected~${WHISPER_MODEL.approxBytes}`);
  if (size < WHISPER_MODEL.approxBytes * 0.99) {
    ctxPromise = null;
    throw new Error(
      `Whisper model файл бүрэн бус (${size} / ~${WHISPER_MODEL.approxBytes} bytes). ` +
        'Дахин татна уу. / STT model incomplete, re-download.',
    );
  }
  return initWhisper({ filePath: path }).catch((e) => {
    ctxPromise = null;
    throw new Error(
      'Whisper ачаалж чадсангүй. / Failed to load STT model. [' +
        (e instanceof Error ? e.message : String(e)) +
        ']',
    );
  });
}

// 16kHz mono float32 PCM → текст. RAG-тэй ижил sequential (4GB): өмнө chat+embed release,
// дараа whisper release → нэг үед нэг model RAM-д.
export async function transcribePcm(pcm: Float32Array): Promise<string> {
  await releaseLocalModel();
  await releaseEmbedModel();
  try {
    const ctx = await getWhisper();
    const { promise } = ctx.transcribeData(pcm.buffer as ArrayBuffer, { language: 'en' });
    const res = await promise;
    return res.result.trim();
  } finally {
    await releaseWhisper();
  }
}

export async function releaseWhisper(): Promise<void> {
  const p = ctxPromise;
  ctxPromise = null;
  const ctx = await p?.catch(() => null);
  await ctx?.release();
}
