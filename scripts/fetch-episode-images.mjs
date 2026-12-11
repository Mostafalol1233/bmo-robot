// Download one still for every episode in the local Adventure Time archive.
//
// Source: TVMaze's public show/episode API (no key). Episode stills are stored
// locally in client/public/episodes so the wiki keeps working offline and does
// not hotlink a third-party CDN. A tiny amount of title matching is needed
// because the local archive and TVMaze split a few two-parters differently.
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const RAW_DIR = path.join(ROOT, 'client/public/episodes/_raw');
const OUT_DIR = path.join(ROOT, 'client/public/episodes');
const WIKI = JSON.parse(fs.readFileSync(path.join(ROOT, 'client/public/wiki-episodes.json'), 'utf8')).episodes;
const SHOW_ID = 82;
const SHOW_URL = 'https://api.tvmaze.com/singlesearch/shows?q=adventure%20time&embed=episodes';

const roman = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8 };

function slug(value) {
  return String(value || 'episode')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function norm(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function partInfo(value) {
  const n = norm(value);
  const m = n.match(/\bpart\s*(i{1,3}|iv|v|vi{0,3}|[1-9])\b/);
  if (!m) return { part: null, base: n };
  const part = /^\d+$/.test(m[1]) ? Number(m[1]) : roman[m[1]] || null;
  return { part, base: n.replace(m[0], ' ').replace(/\s+/g, ' ').trim() };
}

function core(value) {
  return partInfo(value).base.replace(/^the /, '').replace(/:.*$/, '').trim();
}

function episodeKey(ep) {
  return `s${ep.season}-${slug(ep.title)}`;
}

// Titles where TVMaze uses a different name, or splits a two-parter. Keyed by
// "season|normalised local title".
const MANUAL = new Map([
  ['1|wizard', [1, 11]],
  ['1|his hero', [1, 25]],
  ['3|fionna and cake', [3, 9]],
  ['3|holly jolly secrets', [3, 19]],
  ['5|another five more short graybles', [5, 24]],
  ['5|lemonhope', [5, 50]],
  ['6|pajama war', [6, 23]],
  ['7|kings ransom', [7, 20]],
  ['8|lady rainicorn of the crystal dimension', [7, 29]],
]);

function wikipediaTitle(value) {
  return norm(value).replace(/^the /, '');
}

function pick(candidates, ep) {
  if (!candidates.length) return null;
  const wantedPart = partInfo(ep.title).part;
  let pool = candidates;
  if (wantedPart != null) {
    const exactPart = candidates.filter((c) => c.part === wantedPart);
    if (exactPart.length) pool = exactPart;
  }
  // Prefer the candidate from the same season, then the nearest episode number.
  pool = [...pool].sort((a, b) => {
    const seasonA = a.e.season === ep.season ? 0 : Math.abs(a.e.season - ep.season);
    const seasonB = b.e.season === ep.season ? 0 : Math.abs(b.e.season - ep.season);
    if (seasonA !== seasonB) return seasonA - seasonB;
    return Math.abs(a.e.number - (ep.episode || 0)) - Math.abs(b.e.number - (ep.episode || 0));
  });
  return pool[0];
}

const show = await (await fetch(SHOW_URL)).json();
const tv = show._embedded.episodes;
const tvItems = tv.map((e) => ({ e, n: norm(e.name), c: core(e.name), part: partInfo(e.name).part }));

const byNorm = new Map();
const byCore = new Map();
for (const item of tvItems) {
  if (!byNorm.has(item.n)) byNorm.set(item.n, []);
  byNorm.get(item.n).push(item);
  if (!byCore.has(item.c)) byCore.set(item.c, []);
  byCore.get(item.c).push(item);
}

let fandomFallback = null;
async function fandomImage(title) {
  try {
    const url = `https://adventuretime.fandom.com/api.php?action=query&titles=${encodeURIComponent(title)}&prop=pageimages&format=json&pithumbsize=640&redirects=1`;
    const data = await (await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
        Referer: 'https://adventuretime.fandom.com/',
      },
    })).json();
    const page = Object.values(data?.query?.pages || {})[0];
    return page?.thumbnail?.source || null;
  } catch {
    return null;
  }
}

const items = [];
const problems = [];
for (const ep of WIKI) {
  const key = episodeKey(ep);
  let match = null;
  const manual = MANUAL.get(`${ep.season}|${wikipediaTitle(ep.title)}`);
  if (manual) {
    match = tvItems.find((x) => x.e.season === manual[0] && x.e.number === manual[1]) || null;
  }
  if (!match) {
    match = pick(byNorm.get(norm(ep.title)) || [], ep);
  }
  if (!match) {
    match = pick(byCore.get(core(ep.title)) || [], ep);
  }

  let imageUrl = match?.e.image?.original || match?.e.image?.medium || null;
  if (!imageUrl) {
    imageUrl = await fandomImage(ep.title);
    if (!imageUrl && !fandomFallback) {
      fandomFallback = show.image?.original || null;
    }
    imageUrl = imageUrl || fandomFallback;
  }
  if (!imageUrl) {
    problems.push({ key, season: ep.season, title: ep.title, reason: 'no image found' });
    continue;
  }
  items.push({
    key,
    season: ep.season,
    title: ep.title,
    matched: match ? `S${match.e.season}E${match.e.number} ${match.e.name}` : 'manual/fandom',
    imageUrl,
  });
}

console.log(`episodes ${WIKI.length}; images ${items.length}; problems ${problems.length}`);
for (const p of problems) console.log(`  MISSING ${p.key} | ${p.title} | ${p.reason}`);

if (process.argv.includes('--dry')) {
  fs.writeFileSync(path.join(ROOT, 'scripts/episode-image-plan.json'), JSON.stringify(items, null, 2));
  process.exit(0);
}

fs.rmSync(RAW_DIR, { recursive: true, force: true });
fs.mkdirSync(RAW_DIR, { recursive: true });

const force = process.argv.includes('--force');
const pending = items.filter((item) => force || !fs.existsSync(path.join(OUT_DIR, `${item.key}.webp`)));
console.log(`downloading ${pending.length}; reusing ${items.length - pending.length}`);

let done = 0;
const queue = [...pending];
async function worker() {
  while (queue.length) {
    const item = queue.shift();
    const ext = path.extname(new URL(item.imageUrl).pathname) || '.jpg';
    const dest = path.join(RAW_DIR, `${item.key}${ext}`);
    const fromFandom = item.imageUrl.includes('wikia.nocookie.net');
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
      Accept: 'image/avif,image/webp,image/png,image/svg+xml,image/*,*/*;q=0.8',
      Referer: fromFandom ? 'https://adventuretime.fandom.com/' : 'https://www.tvmaze.com/',
    };
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        const res = await fetch(item.imageUrl, { headers });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
        done += 1;
        break;
      } catch (error) {
        if (attempt === 3) {
          console.warn(`  FAILED ${item.key}: ${error.message}`);
        } else {
          await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
        }
      }
    }
  }
}
await Promise.all(Array.from({ length: 5 }, worker));
console.log(`downloaded ${done}/${pending.length}`);

execFileSync('python', [path.join(ROOT, 'scripts/convert-episode-images.py')], { stdio: 'inherit' });

const images = {};
for (const item of items) {
  const file = path.join(OUT_DIR, `${item.key}.webp`);
  if (fs.existsSync(file)) images[item.key] = `/episodes/${item.key}.webp`;
}
const ts = `// Generated by scripts/fetch-episode-images.mjs. Do not edit by hand.\nimport type { WikiEpisode } from './wiki-episodes';\n\nconst IMAGES: Record<string, string> = ${JSON.stringify(images, null, 2)};\n\nexport function episodeImageKey(ep: Pick<WikiEpisode, 'season' | 'title'>): string {\n  const slug = String(ep.title || 'episode')\n    .toLowerCase()\n    .replace(/['’]/g, '')\n    .replace(/[^a-z0-9]+/g, '-')\n    .replace(/^-+|-+$/g, '');\n  return \`s\${ep.season}-\${slug}\`;\n}\n\nexport function getEpisodeImage(ep: Pick<WikiEpisode, 'season' | 'title'>): string {\n  return IMAGES[episodeImageKey(ep)] || '';\n}\n`;
fs.writeFileSync(path.join(ROOT, 'client/src/lib/wiki-episode-images.ts'), ts);
fs.writeFileSync(
  path.join(ROOT, 'client/public/episode-images.json'),
  JSON.stringify({
    generatedAt: new Date().toISOString(),
    source: 'TVMaze episode stills and Adventure Time Wiki title cards',
    images,
  }, null, 2) + '\n',
);
console.log(`wrote ${Object.keys(images).length} image entries`);
