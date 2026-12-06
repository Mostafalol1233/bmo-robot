// PDF / text document assistant. Works locally out of the box and also syncs
// to Supabase when the migration + service key are configured.
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { deleteRows, insertRows, keywordFilter, selectRows, storeConfigured } from './store.js';

const DATA_DIR = new URL('../data/documents/', import.meta.url);
const INDEX_FILE = new URL('index.json', DATA_DIR);

interface DocIndexEntry {
  id: string;
  name: string;
  owner: string;
  page_count: number;
  chunk_count: number;
  created_at: string;
}

interface Chunk {
  content: string;
  page: number;
  index: number;
}

async function readIndex(): Promise<DocIndexEntry[]> {
  try {
    const parsed = JSON.parse(await readFile(INDEX_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeIndex(entries: DocIndexEntry[]): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(INDEX_FILE, JSON.stringify(entries, null, 2), 'utf8');
}

export async function extractText(buffer: Buffer, mime: string): Promise<{ text: string; pages: string[] }> {
  if (mime === 'application/pdf' || /\.pdf$/i.test(mime)) {
    try {
      const mod: any = await import('pdf-parse');
      const parse = mod.default || mod;
      const result = await parse(buffer);
      const text = String(result?.text || '');
      return { text, pages: text.split('\f').filter((page: string) => page.trim()) };
    } catch (error) {
      console.error('[Documents] PDF parse failed:', (error as Error)?.message ?? error);
      return { text: '', pages: [] };
    }
  }
  const text = buffer.toString('utf8');
  return { text, pages: [text] };
}

function chunkPages(pages: string[]): Chunk[] {
  const chunks: Chunk[] = [];
  let index = 0;
  pages.forEach((page, pageIndex) => {
    const sentences = page.replace(/\s+/g, ' ').trim().replace(/([.!?])\s+/g, '$1\n').split('\n');
    let buffer = '';
    const flush = () => {
      if (buffer.trim()) {
        chunks.push({ content: buffer.trim().slice(0, 2000), page: pageIndex + 1, index: index++ });
        buffer = '';
      }
    };
    for (const sentence of sentences) {
      if (buffer && `${buffer} ${sentence}`.length > 900) {
        flush();
        buffer = sentence;
      } else {
        buffer = `${buffer} ${sentence}`.trim();
      }
    }
    flush();
  });
  return chunks;
}

export async function saveDocument(input: {
  name: string;
  type: string;
  base64: string;
  owner?: string;
}): Promise<{ id: string; name: string; pages: number; chunks: number } | null> {
  const match = input.base64.match(/^data:[^;]+;base64,([\s\S]*)$/);
  const buffer = Buffer.from(match ? match[1] : input.base64, 'base64');
  if (!buffer.byteLength) return null;

  const extracted = await extractText(buffer, input.type);
  if (!extracted.text.trim()) return null;
  const chunks = chunkPages(extracted.pages);
  if (!chunks.length) return null;

  const id = randomUUID();
  const entry: DocIndexEntry = {
    id,
    name: input.name.slice(0, 200),
    owner: input.owner || 'public',
    page_count: extracted.pages.length,
    chunk_count: chunks.length,
    created_at: new Date().toISOString(),
  };

  // Local store always works, with zero setup.
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(new URL(`${id}.json`, DATA_DIR), JSON.stringify({ ...entry, chunks }, null, 2), 'utf8');
  const index = await readIndex();
  await writeIndex([entry, ...index.filter((item) => item.id !== id)]);

  // Optional cloud copy for multi-device / multi-user deployments.
  if (storeConfigured()) {
    await insertRows('documents', [entry]).catch(() => null);
    await insertRows(
      'document_chunks',
      chunks.map((chunk) => ({ document_id: id, content: chunk.content, page: chunk.page, chunk_index: chunk.index })),
    ).catch(() => null);
  }

  return { id, name: entry.name, pages: entry.page_count, chunks: chunks.length };
}

function rankChunks(chunks: Chunk[], question: string, limit: number): Chunk[] {
  const words = (question.toLowerCase().match(/[a-z0-9\u0600-\u06ff]{3,}/g) || []).slice(0, 12);
  const scored = chunks.map((chunk) => {
    const text = chunk.content.toLowerCase();
    return { chunk, score: words.reduce((sum, word) => sum + (text.includes(word) ? 1 : 0), 0) };
  });
  const relevant = scored.filter((entry) => entry.score > 0).sort((a, b) => b.score - a.score);
  return (relevant.length ? relevant : scored).slice(0, limit).map((entry) => entry.chunk);
}

/** Retrieve the most relevant passages for the friend's question. */
export async function documentContext(documentId: string, question: string): Promise<string> {
  if (!/^[0-9a-f-]{36}$/i.test(documentId)) return '';

  if (storeConfigured()) {
    const params: Record<string, string> = {
      select: 'content,page,chunk_index',
      document_id: `eq.${documentId}`,
      limit: '12',
    };
    const keyword = keywordFilter(question);
    if (keyword) {
      const [key, value] = keyword.split('=');
      params[key] = value;
    }
    const rows = await selectRows('document_chunks', params);
    if (rows.length) {
      return rows
        .map((row) => `[Page ${row.page ?? '?'}] ${row.content}`)
        .join('\n\n')
        .slice(0, 12000);
    }
  }

  try {
    const stored = JSON.parse(await readFile(new URL(`${documentId}.json`, DATA_DIR), 'utf8'));
    const chunks = rankChunks(Array.isArray(stored.chunks) ? stored.chunks : [], question, 12);
    return chunks.map((chunk) => `[Page ${chunk.page}] ${chunk.content}`).join('\n\n').slice(0, 12000);
  } catch {
    return '';
  }
}

export async function listDocuments(owner = 'public'): Promise<any[]> {
  if (storeConfigured()) {
    const rows = await selectRows('documents', {
      select: 'id,name,page_count,chunk_count,created_at',
      owner: `eq.${owner}`,
      order: 'created_at.desc',
      limit: '50',
    });
    if (rows.length) return rows;
  }
  const index = await readIndex();
  return index
    .filter((entry) => entry.owner === owner)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 50);
}

export async function removeDocument(id: string): Promise<boolean> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return false;
  let ok = false;
  try {
    await unlink(new URL(`${id}.json`, DATA_DIR));
    ok = true;
  } catch {
    ok = false;
  }
  await writeIndex((await readIndex()).filter((entry) => entry.id !== id));
  if (storeConfigured()) {
    await deleteRows('document_chunks', `document_id=eq.${id}`).catch(() => null);
    await deleteRows('documents', `id=eq.${id}`).catch(() => null);
  }
  return ok;
}
