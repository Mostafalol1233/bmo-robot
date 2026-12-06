// Adventure Time lore retrieval. Firecrawl writes to Supabase (preferred) and
// to a local JSON cache (works with zero setup). BMO injects relevant passages
// into every chat automatically when no PDF is active.
import { readFile } from 'node:fs/promises';
import { keywordFilter, selectRows, storeConfigured } from './store.js';

export interface LoreHit {
  title: string;
  content: string;
  kind: string;
  source_url: string;
}

const LOCAL_CACHE = new URL('../data/lore-cache.json', import.meta.url);

async function localLore(question: string, limit: number): Promise<LoreHit[]> {
  try {
    const raw = await readFile(LOCAL_CACHE, 'utf8');
    const data = JSON.parse(raw);
    const chunks: LoreHit[] = Array.isArray(data.chunks) ? data.chunks : [];
    if (!chunks.length) return [];
    const words = (question.toLowerCase().match(/[a-z0-9\u0600-\u06ff]{3,}/g) || []).slice(0, 12);
    const scored = chunks
      .map((hit) => {
        const text = `${hit.title} ${hit.content}`.toLowerCase();
        return { hit, score: words.reduce((sum, word) => sum + (text.includes(word) ? 1 : 0), 0) };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((entry) => entry.hit);
    return scored.length
      ? scored
      : chunks.slice(0, Math.min(limit, 3)).map((hit) => hit);
  } catch {
    return [];
  }
}

export async function searchLore(question: string, limit = 10): Promise<LoreHit[]> {
  if (storeConfigured()) {
    const params: Record<string, string> = {
      select: 'title,content,kind,source_url',
      limit: String(Math.min(Math.max(limit, 1), 30)),
    };
    const keyword = keywordFilter(question);
    if (keyword) {
      const [key, value] = keyword.split('=');
      params[key] = value;
    }
    try {
      const rows = await selectRows('lore_chunks', params);
      if (rows.length) {
        return rows.map((row) => ({
          title: String(row.title || 'Adventure Time'),
          content: String(row.content || ''),
          kind: String(row.kind || 'lore'),
          source_url: String(row.source_url || ''),
        }));
      }
    } catch {
      // Fall through to the local cache.
    }
  }
  return localLore(question, limit);
}

/** Context string injected into the BMO system prompt. */
export async function loreContext(question: string): Promise<string> {
  const hits = await searchLore(question, 8);
  if (!hits.length) return '';
  return hits
    .map((hit) => `[${hit.kind}: ${hit.title}]\n${hit.content.slice(0, 1800)}`)
    .join('\n\n')
    .slice(0, 12000);
}
