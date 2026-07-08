import { RAG, SYSTEM_PROMPT } from '@/constants/model';
import { embedPassage, embedQuery, releaseEmbedModel } from '@/services/embeddings';
import { chunkText, type Entry } from '@/services/ingest';
import { releaseLocalModel } from '@/services/llama';
import { countChunks, insertChunk, searchChunks, type Hit } from '@/services/vector-store';

// Low-RAM (ж: 4GB) утсанд chat + embed context зэрэг багтахгүй тул ДАРААЛАН ажиллуулна:
// embed ажлын өмнө chat-ыг release, дараа embed-ийг release → нэг үед зөвхөн нэг model RAM-д.
// chat context дараа хэрэглэгдэхдээ lazy дахин ачаалагдана.
async function withEmbeddingOnly<T>(fn: () => Promise<T>): Promise<T> {
  await releaseLocalModel();
  try {
    return await fn();
  } finally {
    await releaseEmbedModel();
  }
}

// entries → (хэт урт бол chunk) → embedPassage → sqlite persist. Хадгалсан chunk тоог буцаана.
export async function ingestEntries(entries: Entry[]): Promise<number> {
  return withEmbeddingOnly(async () => {
    let n = 0;
    for (const e of entries) {
      const pieces =
        e.text.length > RAG.chunkChars
          ? chunkText(e.text, e.source, RAG.chunkChars, RAG.chunkOverlap)
          : [e];
      for (const p of pieces) {
        await insertChunk(p.text, p.source, await embedPassage(p.text));
        n++;
      }
    }
    return n;
  });
}

// Асуултыг embed → top-k cosine хайлт.
export async function retrieve(query: string): Promise<Hit[]> {
  if ((await countChunks()) === 0) return [];
  return withEmbeddingOnly(async () => searchChunks(await embedQuery(query), RAG.topK));
}

// Олдсон context-ыг system message болгоно. Context байхгүй бол энгийн system prompt.
export function buildSystemPrompt(hits: Hit[]): string {
  if (hits.length === 0) return SYSTEM_PROMPT;
  const context = hits.map((h, i) => `[${i + 1}] ${h.text}`).join('\n\n');
  return (
    'Use ONLY the context below to answer the question. If the answer is not in the ' +
    "context, say you don't know. Reply in the user's language.\n\n" +
    `--- Context ---\n${context}`
  );
}
