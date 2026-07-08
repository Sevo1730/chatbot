import { initLlama, type LlamaContext, type RNLlamaOAICompatibleMessage } from 'llama.rn';

import { LLAMA, MODEL } from '@/constants/model';
import { modelPath } from '@/services/model-download';
import type { ChatMessage } from '@/services/remote-chat';

// Нэг context-ыг lazy-load хийж кэшлэнэ. Ачаалж чадаагүй бол дараа дахин оролдохоор reset.
let ctxPromise: Promise<LlamaContext> | null = null;

async function getContext(): Promise<LlamaContext> {
  if (!ctxPromise) {
    ctxPromise = initLlama({
      model: modelPath(MODEL.filename),
      n_ctx: LLAMA.nCtx,
      n_gpu_layers: LLAMA.nGpuLayers,
    }).catch((e) => {
      ctxPromise = null; // retry-д зориулж reset
      // OOM/ачаалалтын алдааг crash биш, ойлгомжтой мессеж болгоно.
      throw new Error(
        'Local model ачаалж чадсангүй — RAM хүрэлцэхгүй байж магадгүй ' +
          '(3B model ~3–4GB чөлөөт RAM шаардана). Settings-д nGpuLayers/nCtx бууруулж үзнэ үү. ' +
          '/ Failed to load local model, likely out of memory. ' +
          `[${e instanceof Error ? e.message : String(e)}]`,
      );
    });
  }
  return ctxPromise;
}

// Token-уудыг onToken-оор stream-даж, tok/s-ийг llama.rn-ийн timings-аас авна (гараар хэмжихгүй).
export async function streamLocalChat(
  messages: ChatMessage[],
  onToken: (delta: string) => void,
): Promise<{ text: string; tokensPerSecond: number }> {
  const ctx = await getContext();
  const result = await ctx.completion(
    {
      messages: messages as RNLlamaOAICompatibleMessage[],
      n_predict: LLAMA.nPredict,
      temperature: 0.7,
      stop: ['<|im_end|>'],
    },
    (data) => {
      if (data.token) onToken(data.token);
    },
  );
  const tokensPerSecond = result.timings?.predicted_per_second ?? 0;
  console.log(
    `[llama] ${tokensPerSecond.toFixed(1)} tok/s (${result.timings?.predicted_n ?? 0} tokens)`,
  );
  return { text: result.text ?? '', tokensPerSecond };
}

export async function releaseLocalModel(): Promise<void> {
  const p = ctxPromise;
  ctxPromise = null;
  const ctx = await p?.catch(() => null);
  await ctx?.release();
}
