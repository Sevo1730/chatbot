import { readAsStringAsync } from 'expo-file-system/legacy';

export type Entry = { text: string; source: string };

// Урт текстийг overlap-той chunk болгоно (.txt эсвэл хэт урт JSON item-д).
export function chunkText(text: string, source: string, size: number, overlap: number): Entry[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const step = Math.max(1, size - overlap);
  const out: Entry[] = [];
  for (let i = 0; i < clean.length; i += step) {
    out.push({ text: clean.slice(i, i + size), source });
    if (i + size >= clean.length) break;
  }
  return out;
}

// JSON: string[] эсвэл {text, source?}[].
export function entriesFromJson(data: unknown, source: string): Entry[] {
  if (!Array.isArray(data)) throw new Error('JSON must be an array');
  return data.map((item, i) => {
    if (typeof item === 'string') return { text: item, source: `${source}#${i}` };
    if (item && typeof item === 'object' && 'text' in item) {
      const o = item as { text: unknown; source?: unknown };
      return { text: String(o.text), source: o.source ? String(o.source) : `${source}#${i}` };
    }
    throw new Error('JSON items must be strings or objects with a "text" field');
  });
}

// Ирээдүйд таны файлд: URI-аас уншаад өргөтгөлөөр (.json/.txt) parse.
export async function entriesFromUri(uri: string, size: number, overlap: number): Promise<Entry[]> {
  const content = await readAsStringAsync(uri);
  const name = uri.split('/').pop() ?? uri;
  if (name.endsWith('.json')) return entriesFromJson(JSON.parse(content), name);
  return chunkText(content, name, size, overlap);
}
