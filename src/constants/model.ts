// Qwen2.5 1.5B Instruct, GGUF Q4_K_M — single-file build (bartowski), ~1GB.
// (3B нь CPU-only утсан дээр хэт удаан байсан тул 1.5B руу сольсон.)
// Bundle-д ХИЙХГҮЙ: app доторх татах flow-оор нэг л удаа татаад device-д хадгална.
export const MODEL = {
  filename: 'Qwen2.5-1.5B-Instruct-Q4_K_M.gguf',
  url: 'https://huggingface.co/bartowski/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/Qwen2.5-1.5B-Instruct-Q4_K_M.gguf',
  // Бодит файлын хэмжээ (HF Content-Length). isDownloaded бүрэн эсэхийг үүгээр шалгадаг тул
  // яг таарч байх ёстой — overestimate байвал бүрэн файлыг ч "дутуу" гэж андуурна.
  approxBytes: 986_048_768,
  sizeLabel: '~1GB',
} as const;

// Embedding model — multilingual-e5-small GGUF (q4_k_m), ~124MB. Chat model-оос ТУСАД нь
// 2 дахь llama.rn context болж ачаалагдана (embedding: true). RAG идэвхжүүлэхэд л татна.
// keisuke-miyako conversion: tokenizer.ggml.model/.pre metadata БҮРЭН (cstr-т дутуу байсан
// тул llama.rn "Failed to load model" өгдөг байв).
export const EMBED_MODEL = {
  filename: 'multilingual-e5-small-Q4_k_m.gguf',
  url: 'https://huggingface.co/keisuke-miyako/multilingual-e5-small-gguf-q4_k_m/resolve/main/multilingual-e5-small-Q4_k_m.gguf',
  approxBytes: 124_350_304,
  sizeLabel: '~124MB',
} as const;

// RAG chunk/retrieval тохиргоо.
export const RAG = { chunkChars: 700, chunkOverlap: 100, topK: 4 } as const;

// STT — whisper base GGML (multilingual, ~148MB). ggerganov/whisper.cpp official.
// Bundle хийхгүй, эхний удаа татна. (.bin тул deleteStaleModels-ийн .gguf шүүлтэд өртөхгүй.)
export const WHISPER_MODEL = {
  filename: 'ggml-base.bin',
  url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin',
  approxBytes: 147_951_465,
  sizeLabel: '148MB',
} as const;

// llama.rn tuning knob — perf ↔ RAM тэнцвэр. Device дээр tok/s хэмжсэний дараа тохируул:
//  nGpuLayers-ыг бууруулах → RAM бага, удаан (OOM болвол эхлээд үүнийг бууруул).
//  nCtx-ыг бууруулах → RAM бага. nPredict → хариултын дээд урт.
export const LLAMA = { nCtx: 2048, nGpuLayers: 99, nPredict: 512 } as const;

// System prompt — English + Монгол хоёуланг ойлгож, хэрэглэгчийн хэлээр хариулна.
export const SYSTEM_PROMPT =
  'You are a helpful assistant. Reply in the same language the user writes in ' +
  '(English or Mongolian / Монгол хэл).';
