import * as SQLite from 'expo-sqlite';

// Vector-ыг expo-sqlite-д BLOB болгож persist. Хайлт нь memory-д (cache) cosine scan —
// хэдэн мянган chunk-д ms-ийн хурд, sqlite-vec/ANN шаардлагагүй.
// ponytail: linear scan O(n·d). 10k+ chunk болбол sqlite-vec руу шилжинэ.
export type Hit = { text: string; source: string; score: number };
type Row = { text: string; source: string; vector: Float32Array };

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;
let cache: Row[] | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('rag.db').then(async (db) => {
      await db.execAsync(
        'CREATE TABLE IF NOT EXISTS chunks (id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
          'text TEXT NOT NULL, source TEXT NOT NULL, vector BLOB NOT NULL);',
      );
      return db;
    });
  }
  return dbPromise;
}

const toBytes = (v: Float32Array) => new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
// BLOB-оос буцаж — alignment-д зориулж хуулбарлана.
const toFloat32 = (b: Uint8Array) =>
  new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));

async function loadCache(): Promise<Row[]> {
  if (cache) return cache;
  const db = await getDb();
  const rows = await db.getAllAsync<{ text: string; source: string; vector: Uint8Array }>(
    'SELECT text, source, vector FROM chunks;',
  );
  cache = rows.map((r) => ({ text: r.text, source: r.source, vector: toFloat32(r.vector) }));
  return cache;
}

export async function insertChunk(text: string, source: string, vector: Float32Array): Promise<void> {
  const db = await getDb();
  await db.runAsync('INSERT INTO chunks (text, source, vector) VALUES (?, ?, ?);', text, source, toBytes(vector));
  (await loadCache()).push({ text, source, vector });
}

export async function countChunks(): Promise<number> {
  return (await loadCache()).length;
}

export async function clearChunks(): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM chunks;');
  cache = [];
}

// Normalized vector-ууд тул dot = cosine similarity.
export async function searchChunks(query: Float32Array, k: number): Promise<Hit[]> {
  const rows = await loadCache();
  return rows
    .map((r) => ({ text: r.text, source: r.source, score: dot(query, r.vector) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

function dot(a: Float32Array, b: Float32Array): number {
  let s = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) s += a[i] * b[i];
  return s;
}
