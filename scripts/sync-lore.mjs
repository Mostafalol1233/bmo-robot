/**
 * Adventure Time lore sync - Firecrawl first, free MediaWiki API as fallback.
 * Run: npm run sync:lore
 * Writes to Supabase tables lore_chunks and lore_images (see migration 0002).
 */
import { config } from 'dotenv';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

config();

const LOCAL_CACHE = new URL('../server/data/lore-cache.json', import.meta.url);

const FIRECRAWL_KEY =
  process.env.FIRECRAWL_API_KEY ||
  process.env.Scrapefirecrawlkey ||
  process.env.FIRECRAWL_KEY ||
  '';
const SUPABASE_URL = (
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || ''
).replace(/\/$/, '');
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

const CHARACTERS = [
  'Finn', 'Jake', 'Princess_Bubblegum', 'Marceline', 'BMO', 'Ice_King',
  'Lumpy_Space_Princess', 'Flame_Princess', 'Lady_Rainicorn', 'Lemongrab',
  'Fionna', 'Cake', 'Simon_Petrikov', 'Bonniebelly', 'Lemony_Profit',
  'The_Lich', 'Golb', 'Prismo', 'Jake_the_Dog', 'Rainicorn',
];
const PLACES = [
  'Land_of_Ooo', 'Candy_Kingdom', 'Tree_Fort', 'Nightosphere', 'Ice_Kingdom',
  'Lumpy_Space', 'Fire_Kingdom', 'Wildberry_Kingdom', 'The_Nightosphere',
];
const EPISODES = [
  'List_of_Adventure_Time_episodes',
  ...Array.from({ length: 10 }, (_, i) => `Season_${i + 1}`),
  'Adventure_Time_(season_1)', 'Adventure_Time_(season_2)',
  'Adventure_Time_(season_3)', 'Adventure_Time_(season_4)',
  'Adventure_Time_(season_5)', 'Adventure_Time_(season_6)',
  'Adventure_Time_(season_7)', 'Adventure_Time_(season_8)',
  'Adventure_Time_(season_9)', 'Adventure_Time_(season_10)',
];
const EXTRA = ['Adventure_Time', 'List_of_characters', 'Adventure_Time_minisodes'];

const SEEDS = [
  ...CHARACTERS.map((title) => ({ title, url: `https://adventuretime.fandom.com/wiki/${title}`, kind: 'character' })),
  ...PLACES.map((title) => ({ title, url: `https://adventuretime.fandom.com/wiki/${title}`, kind: 'location' })),
  ...EPISODES.map((title) => ({ title, url: `https://adventuretime.fandom.com/wiki/${title}`, kind: 'episodes' })),
  ...EXTRA.map((title) => ({ title, url: `https://en.wikipedia.org/wiki/${title}`, kind: 'overview' })),
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function chunk(text, max = 1400) {
  const clean = text.replace(/\s+/g, ' ').trim();
  const parts = [];
  let buffer = '';
  for (const sentence of clean.split(/(?<=[.!?])\s+/)) {
    if (buffer && `${buffer} ${sentence}`.length > max) {
      parts.push(buffer);
      buffer = sentence;
    } else {
      buffer = `${buffer} ${sentence}`.trim();
    }
  }
  if (buffer) parts.push(buffer);
  return parts.filter((part) => part.length > 40);
}

async function firecrawl(url) {
  if (!FIRECRAWL_KEY) return null;
  for (const version of ['v2', 'v1']) {
    try {
      const response = await fetch(`https://api.firecrawl.dev/${version}/scrape`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${FIRECRAWL_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url, formats: ['markdown', 'images'] }),
      });
      if (!response.ok) continue;
      const json = await response.json();
      const data = json.data || json;
      const markdown = String(data.markdown || data.content || '');
      if (markdown.length < 100) continue;
      return { markdown, images: Array.isArray(data.images) ? data.images : [] };
    } catch (error) {
      console.warn(`  Firecrawl ${version} failed: ${error.message}`);
    }
  }
  return null;
}

async function mediaWiki(title, url) {
  try {
    const api = url.includes('wikipedia.org')
      ? 'https://en.wikipedia.org/w/api.php'
      : 'https://adventuretime.fandom.com/api.php';
    const page = encodeURIComponent(title.replace(/_/g, ' '));
    const response = await fetch(
      `${api}?action=query&prop=extracts&explaintext=1&redirects=1&format=json&titles=${page}`,
      { headers: { 'User-Agent': 'BMO-Lore-Sync/1.0 (fan project)' } },
    );
    if (!response.ok) return null;
    const json = await response.json();
    const pages = Object.values(json?.query?.pages || {});
    const extract = String(pages[0]?.extract || '');
    return extract.length > 100 ? { markdown: extract, images: [] } : null;
  } catch {
    return null;
  }
}

let cloudAvailable = Boolean(SUPABASE_URL && SERVICE_KEY);

async function insert(table, rows) {
  if (!rows.length || !cloudAvailable) return false;
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
      method: 'POST',
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(rows),
    });
    if (!response.ok) {
      console.warn(`  Insert ${table}: ${response.status} ${(await response.text()).slice(0, 160)}`);
      return false;
    }
    return true;
  } catch (error) {
    if (cloudAvailable) {
      console.warn(`  Cloud unavailable (${error.cause?.code || error.message}) - using local cache only`);
      cloudAvailable = false;
    }
    return false;
  }
}

async function fetchPage(seed, attempt = 0) {
  let result = await firecrawl(seed.url);
  if (!result) {
    await sleep(300 + attempt * 900);
    result = await mediaWiki(seed.title, seed.url);
  }
  return result;
}

async function ingest(seed, result, state) {
  const title = seed.title.replace(/_/g, ' ');
  const rows = chunk(result.markdown).map((part) => ({
    title,
    kind: seed.kind,
    content: part,
    source_url: seed.url,
    metadata: { synced_at: new Date().toISOString() },
  }));
  if (rows.length) {
    await insert('lore_chunks', rows);
    state.localChunks.push(...rows);
    state.chunkCount += rows.length;
  }

  const images = (result.images || [])
    .map((image) => (typeof image === 'string' ? image : image?.url || image?.src))
    .filter((url) => typeof url === 'string' && /^https?:\/\//.test(url))
    .slice(0, 40)
    .map((url, index) => ({ id: `${seed.title}-${index}`.slice(0, 200), title, url, source_url: seed.url, kind: seed.kind }));
  if (images.length) {
    await insert('lore_images', images);
    state.imageCount += images.length;
  }

  state.report.push({ title: seed.title, chunks: rows.length, images: images.length, source: 'ok' });
  console.log(`+ ${seed.title}: ${rows.length} chunks, ${images.length} images`);
}

async function main() {
  if (!SUPABASE_URL || !SERVICE_KEY) {
    console.error('Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY in .env');
    process.exit(1);
  }
  console.log(`Firecrawl key: ${FIRECRAWL_KEY ? 'found' : 'not found (MediaWiki fallback only)'}`);
  console.log(`Syncing ${SEEDS.length} Adventure Time pages...`);

  const state = { chunkCount: 0, imageCount: 0, localChunks: [], failures: [], report: [] };
  try {
    const existing = JSON.parse(await readFile(LOCAL_CACHE, 'utf8'));
    state.localChunks = Array.isArray(existing.chunks) ? existing.chunks : [];
    console.log(`Resuming with ${state.localChunks.length} cached chunks.`);
  } catch {
    // First run.
  }
  const cachedSources = new Set(state.localChunks.map((chunk) => chunk.source_url));

  for (const seed of SEEDS) {
    if (cachedSources.has(seed.url)) {
      console.log(`= ${seed.title}: already cached`);
      continue;
    }
    const result = await fetchPage(seed);
    if (!result) {
      state.failures.push(seed.title);
      console.log(`- ${seed.title}: no data`);
      continue;
    }
    await ingest(seed, result, state);
    await sleep(250);
  }

  if (state.failures.length) {
    console.log(`\nRetrying ${state.failures.length} pages with longer delays...`);
    const remaining = [];
    for (const title of state.failures) {
      const seed = SEEDS.find((item) => item.title === title);
      await sleep(2500);
      const result = await fetchPage(seed, 1);
      if (!result) {
        remaining.push(title);
        console.log(`- ${title}: still no data`);
        continue;
      }
      await ingest(seed, result, state);
    }
    state.failures = remaining;
  }

  await mkdir(new URL('../server/data/', import.meta.url), { recursive: true });
  await writeFile(
    LOCAL_CACHE,
    JSON.stringify({ syncedAt: new Date().toISOString(), chunks: state.localChunks }, null, 2),
  );
  await writeFile(
    new URL('./lore-sync-report.json', import.meta.url),
    JSON.stringify({ syncedAt: new Date().toISOString(), chunkCount: state.chunkCount, imageCount: state.imageCount, failures: state.failures, report: state.report }, null, 2),
  );
  console.log(`\nDone: +${state.chunkCount} chunks, +${state.imageCount} images, ${state.failures.length} failures. Cache total: ${state.localChunks.length}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
