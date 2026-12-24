// PDF / text document assistant. Development uses local files; serverless
// deployments use Supabase because their packaged filesystem is not persistent.
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { deleteRowsStrict, insertRowsStrict, keywordFilter, selectRowsStrict, storeConfigured } from './store.js';
import { MAX_DOCUMENT_BYTES } from '../../shared/document-limits.js';

const DATA_DIR = new URL('../data/documents/', import.meta.url);
const INDEX_FILE = new URL('index.json', DATA_DIR);
const SERVERLESS_RUNTIME = Boolean(process.env.VERCEL || process.env.NETLIFY);

export class DocumentStorageError extends Error {
  readonly code = 'DOCUMENT_STORAGE_UNAVAILABLE';

  constructor(message = 'Document storage is unavailable') {
    super(message);
    this.name = 'DocumentStorageError';
  }
}

export function isDocumentStorageError(error: unknown): error is DocumentStorageError {
  return error instanceof DocumentStorageError ||
    (typeof error === 'object' && error !== null && 'code' in error &&
      (error as { code?: unknown }).code === 'DOCUMENT_STORAGE_UNAVAILABLE');
}

function requireCloudStore(): void {
  if (process.env.BMO_DOCUMENT_STORAGE_ENABLED !== 'true') {
    throw new DocumentStorageError('Cloud document storage is disabled until its access policy is configured');
  }
  if (!storeConfigured()) {
    throw new DocumentStorageError('Cloud document storage is not configured for this deployment');
  }
}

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
  if (!buffer.byteLength || buffer.byteLength > MAX_DOCUMENT_BYTES) return null;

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

  if (SERVERLESS_RUNTIME) {
    requireCloudStore();
    try {
      await insertRowsStrict('documents', [entry]);
      await insertRowsStrict(
        'document_chunks',
        chunks.map((chunk) => ({ document_id: id, content: chunk.content, page: chunk.page, chunk_index: chunk.index })),
      );
    } catch (error) {
      // Avoid leaving a visible document without its searchable content.
      await deleteRowsStrict('document_chunks', `document_id=eq.${id}`).catch(() => undefined);
      await deleteRowsStrict('documents', `id=eq.${id}`).catch(() => undefined);
      throw new DocumentStorageError(`Could not save the document to cloud storage: ${(error as Error)?.message ?? error}`);
    }
  } else {
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(new URL(`${id}.json`, DATA_DIR), JSON.stringify({ ...entry, chunks }, null, 2), 'utf8');
    const index = await readIndex();
    await writeIndex([entry, ...index.filter((item) => item.id !== id)]);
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

  if (SERVERLESS_RUNTIME) {
    requireCloudStore();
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
    const rows = await selectRowsStrict('document_chunks', params).catch((error) => {
      throw new DocumentStorageError(`Could not read document context from cloud storage: ${(error as Error)?.message ?? error}`);
    });
    return rows
      .map((row) => `[Page ${row.page ?? '?'}] ${row.content}`)
      .join('\n\n')
      .slice(0, 12000);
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
  if (SERVERLESS_RUNTIME) {
    requireCloudStore();
    return selectRowsStrict('documents', {
      select: 'id,name,page_count,chunk_count,created_at',
      owner: `eq.${owner}`,
      order: 'created_at.desc',
      limit: '50',
    }).catch((error) => {
      throw new DocumentStorageError(`Could not list documents from cloud storage: ${(error as Error)?.message ?? error}`);
    });
  }

  const index = await readIndex();
  return index
    .filter((entry) => entry.owner === owner)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 50);
}

export async function removeDocument(id: string): Promise<boolean> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return false;

  if (SERVERLESS_RUNTIME) {
    requireCloudStore();
    try {
      await deleteRowsStrict('document_chunks', `document_id=eq.${id}`);
      await deleteRowsStrict('documents', `id=eq.${id}`);
      return true;
    } catch (error) {
      throw new DocumentStorageError(`Could not remove the document from cloud storage: ${(error as Error)?.message ?? error}`);
    }
  }

  let ok = false;
  try {
    await unlink(new URL(`${id}.json`, DATA_DIR));
    ok = true;
  } catch {
    ok = false;
  }
  await writeIndex((await readIndex()).filter((entry) => entry.id !== id));
  return ok;
}
