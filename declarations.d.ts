// Expo web CSS imports — template нь эдгээрийг ашигладаг ч type decl дутуу ирдэг.
declare module '*.css';
declare module '*.module.css' {
  const classes: { readonly [key: string]: string };
  export default classes;
}

// whisper.rn-ий package.json exports-ийн "./*" types template TS-ийн module resolution-д
// таардаггүй тул bare import олдохгүй (Metro runtime-д ажиллана). Ашигладаг API-г минимал
// ambient decl-ээр зарлав (node_modules/whisper.rn/lib/typescript/-тэй тааруулсан).
declare module 'whisper.rn' {
  export type TranscribeResult = {
    result: string;
    language: string;
    segments: { text: string; t0: number; t1: number }[];
  };
  export type TranscribeOptions = { language?: string; maxLen?: number };
  export class WhisperContext {
    transcribe(
      filePathOrBase64: string | number,
      options?: TranscribeOptions,
    ): { stop: () => Promise<void>; promise: Promise<TranscribeResult> };
    transcribeData(
      data: string | ArrayBuffer,
      options?: TranscribeOptions,
    ): { stop: () => Promise<void>; promise: Promise<TranscribeResult> };
    release(): Promise<void>;
  }
  export function initWhisper(options: {
    filePath: string | number;
    useGpu?: boolean;
    useFlashAttn?: boolean;
  }): Promise<WhisperContext>;
}
