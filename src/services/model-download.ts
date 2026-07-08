import {
  createDownloadResumable,
  deleteAsync,
  documentDirectory,
  getInfoAsync,
  readDirectoryAsync,
} from 'expo-file-system/legacy';

// Legacy API-ийг зориудаар: SDK 54-ийн шинэ File API-д progress callback байхгүй.
// createDownloadResumable нь totalBytesWritten/Expected өгдөг тул 2GB-д progress bar боломжтой.
export function modelPath(filename: string): string {
  return `${documentDirectory}${filename}`;
}

export async function isDownloaded(filename: string): Promise<boolean> {
  const info = await getInfoAsync(modelPath(filename));
  return info.exists && (info.size ?? 0) > 0;
}

// Хуучин/солигдсон .gguf файлуудыг устгана (keep жагсаалтад байхгүйг) — сул зай чөлөөлнө.
export async function deleteStaleModels(keep: string[]): Promise<void> {
  if (!documentDirectory) return;
  const files = await readDirectoryAsync(documentDirectory);
  await Promise.all(
    files
      .filter((f) => f.endsWith('.gguf') && !keep.includes(f))
      .map((f) => deleteAsync(modelPath(f), { idempotent: true })),
  );
}

// frac (0..1) буцаана. HF/CDN Content-Length өгөхгүй бол approxBytes-аар тооцно.
export async function downloadModel(
  url: string,
  filename: string,
  approxBytes: number,
  onProgress: (frac: number) => void,
): Promise<string> {
  const dl = createDownloadResumable(url, modelPath(filename), {}, (p) => {
    const total = p.totalBytesExpectedToWrite > 0 ? p.totalBytesExpectedToWrite : approxBytes;
    onProgress(Math.min(p.totalBytesWritten / total, 1));
  });
  const res = await dl.downloadAsync();
  if (!res) throw new Error('Download interrupted');
  return res.uri;
}
