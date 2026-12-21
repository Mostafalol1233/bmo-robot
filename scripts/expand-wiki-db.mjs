// Expand the Adventure Time wiki database:
//   1. Mirror the remote character images into client/public/wiki/characters.
//   2. Add more characters (Fandom intro + main image) into wiki-content.ts.
//   3. Build a Locations dataset (wiki-locations.ts) with local WebP images.
//
// Usage: node scripts/expand-wiki-db.mjs [--characters=150] [--skip-characters]
// Source content is CC BY-SA, courtesy of the Adventure Time Wiki community.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const PUBLIC_WIKI = path.join(root, 'client/public/wiki');
const CONTENT_FILE = path.join(root, 'client/src/lib/wiki-content.ts');
const LOCATIONS_FILE = path.join(root, 'client/src/lib/wiki-locations.ts');
const TMP = path.join(process.env.TEMP || '/tmp', 'opencode', 'wiki-expand');
fs.mkdirSync(TMP, { recursive: true });

const args = process.argv.slice(2);
const TARGET_CHARACTERS = Number(args.find((a) => a.startsWith('--characters='))?.split('=')[1] || 150);
const SKIP_CHARACTERS = args.includes('--skip-characters');
const API = 'https://adventuretime.fandom.com/api.php';
const UA = 'BMORobotWikiArchive/1.0 (static data export script)';

const CONTENT_HEADER = `// AUTO-GENERATED/EXPANDED from the free Adventure Time Wiki (MediaWiki/Fandom).
// Images are stored locally under client/public/wiki so the wiki works offline.
// Content is CC-BY-SA, courtesy of the wiki community.
export interface WikiCharacter {
  title: string;
  extract: string;
  sourceUrl: string;
  main: string;
  gallery: string[];
}

`;

const LOCATIONS_HEADER = `// AUTO-GENERATED from the free Adventure Time Wiki (MediaWiki/Fandom).
// Images are stored locally under client/public/wiki/locations.
// Content is CC-BY-SA, courtesy of the wiki community.
export interface WikiLocation {
  title: string;
  extract: string;
  sourceUrl: string;
  image: string;
}

`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function parseCharacters() {
  const source = fs.readFileSync(CONTENT_FILE, 'utf8');
  let body = source.slice(source.indexOf('export const WIKI_CHARACTERS'));
  body = body
    .replace(/^export const WIKI_CHARACTERS: Record<string, WikiCharacter> = /, '')
    .replace(/;\s*$/, '')
    .replace(/,\s*([}\]])/g, '$1');
  return JSON.parse(body);
}

function parseLocations() {
  if (!fs.existsSync(LOCATIONS_FILE)) return {};
  const source = fs.readFileSync(LOCATIONS_FILE, 'utf8');
  let body = source.slice(source.indexOf('export const WIKI_LOCATIONS'));
  body = body
    .replace(/^export const WIKI_LOCATIONS: Record<string, WikiLocation> = /, '')
    .replace(/;\s*$/, '')
    .replace(/,\s*([}\]])/g, '$1');
  return JSON.parse(body);
}

function slugify(title) {
  return String(title)
    .toLowerCase()
    .replace(/['â€™]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function decodeEntities(text) {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)));
}

function cleanText(html) {
  return decodeEntities(
    String(html)
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<sup[\s\S]*?<\/sup>/gi, '')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\[\d+\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Intro paragraphs from a Fandom article (infobox/tables removed). */
function extractIntro(html) {
  let h = String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<aside[\s\S]*?<\/aside>/gi, '')
    .replace(/<table[\s\S]*?<\/table>/gi, '')
    .replace(/<figure[\s\S]*?<\/figure>/gi, '')
    .replace(/<div[^>]*class="[^"]*(?:portable-infobox|infobox|navbox|toc|references)[^"]*"[^>]*>[\s\S]*?<\/div>/gi, '');
  const noise = /Join the quest|Fandom homepage|Switch to Dark Theme|Sign In|Explore properties|Advertisement/i;
  // Newer Fandom pages put the lede text directly inside the parser output
  // instead of <p> tags, so keep any text before the first paragraph too.
  const firstP = h.search(/<p\b/i);
  const lead = firstP > 0 ? cleanText(h.slice(0, firstP)) : '';
  const paragraphs = [lead, ...[...h.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => cleanText(m[1]))]
    .map((text) => text.replace(/Join the quest.*$/i, '').trim())
    .filter((text) => text.length >= 25)
    .filter((text) => !noise.test(text));
  let out = '';
  for (const paragraph of paragraphs) {
    if (out && (out + '\n\n' + paragraph).length > 1500) break;
    out += (out ? '\n\n' : '') + paragraph;
  }
  if (out.length >= 70) return out.slice(0, 1600).trim();
  const raw = cleanText(h)
    .replace(/Join the quest.*$/i, '')
    .trim();
  // Never fall back to raw infobox rows like "| firstintroduced = ...".
  if (raw.length >= 70 && !/\|\s*[a-z]+\s*=/.test(raw.slice(0, 300))) {
    return raw.slice(0, 1600).trim();
  }
  return out.slice(0, 1600).trim();
}

async function fetchJson(url, tries = 3) {
  for (let i = 0; i < tries; i += 1) {
    try {
      const response = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      if (i === tries - 1) throw error;
      await sleep(500 * (i + 1));
    }
  }
  return null;
}

async function fetchBuffer(url, tries = 3) {
  for (let i = 0; i < tries; i += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
          Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
          Referer: 'https://adventuretime.fandom.com/',
        },
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      if (i === tries - 1) throw error;
      await sleep(600 * (i + 1));
    }
  }
  return null;
}

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  async function run() {
    while (next < items.length) {
      const index = next++;
      results[index] = await worker(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}

/** Batch query pageimages for up to 50 titles. Returns Map title -> original image URL. */
async function queryPageImages(titles) {
  const out = new Map();
  for (let i = 0; i < titles.length; i += 45) {
    const batch = titles.slice(i, i + 45);
    const url = `${API}?action=query&prop=pageimages&piprop=original&redirects=1&format=json&origin=*&titles=${encodeURIComponent(batch.join('|'))}`;
    const data = await fetchJson(url);
    const pages = data?.query?.pages ? Object.values(data.query.pages) : [];
    const byTitle = new Map(pages.filter((p) => p.original?.source).map((p) => [String(p.title).toLowerCase(), p.original.source]));
    // Follow MediaWiki normalization/redirects so requested titles like
    // "Land of Ooo" resolve to the canonical page ("Ooo") and its image.
    const follow = new Map();
    for (const row of [...(data?.query?.normalized || []), ...(data?.query?.redirects || [])]) {
      follow.set(String(row.from).toLowerCase(), String(row.to).toLowerCase());
    }
    for (const requested of batch) {
      let key = requested.toLowerCase();
      for (let hops = 0; hops < 6 && !byTitle.has(key) && follow.has(key); hops += 1) {
        key = follow.get(key);
      }
      const source = byTitle.get(key);
      if (source) out.set(requested, source);
    }
  }
  return out;
}

async function fetchIntro(title) {
  const url = `${API}?action=parse&page=${encodeURIComponent(title)}&prop=text&section=0&format=json&origin=*&disablelimitreport=1&disableeditsection=1&disabletoc=1&redirects=1`;
  const data = await fetchJson(url);
  return extractIntro(data?.parse?.text?.['*'] || '');
}

async function categoryMembers(limit = 1400) {
  const titles = [];
  let cont = '';
  while (titles.length < limit) {
    let url = `${API}?action=query&list=categorymembers&cmtitle=Category:Characters&cmtype=page&cmlimit=500&format=json&origin=*`;
    if (cont) url += `&cmcontinue=${encodeURIComponent(cont)}`;
    const data = await fetchJson(url);
    for (const row of data?.query?.categorymembers || []) titles.push(row.title);
    cont = data?.continue?.cmcontinue || '';
    if (!cont) break;
  }
  return titles;
}

/** Convert (resize + WebP) downloaded images in a single Python/Pillow pass. */
function convertImages(manifest) {
  if (!manifest.length) return;
  const manifestFile = path.join(TMP, 'convert.json');
  fs.writeFileSync(manifestFile, JSON.stringify(manifest));
  const py = `
import json, sys
from PIL import Image
items = json.load(open(sys.argv[1], encoding='utf-8'))
for item in items:
    try:
        im = Image.open(item['input'])
        im.load()
        if getattr(im, 'is_animated', False):
            im.seek(0)
        if im.mode in ('RGBA', 'LA', 'P'):
            im = im.convert('RGBA')
        else:
            im = im.convert('RGB')
        im.thumbnail((640, 640), Image.LANCZOS)
        import os
        os.makedirs(os.path.dirname(item['output']), exist_ok=True)
        im.save(item['output'], 'WEBP', quality=82, method=6)
    except Exception as exc:
        print('convert-failed', item.get('input'), exc, file=sys.stderr)
        sys.exit(1)
`;
  execFileSync('python', ['-c', py, manifestFile], { stdio: 'inherit' });
}

function extFromUrl(url, fallback = '.jpg') {
  const m = String(url).split('?')[0].match(/\.([a-z0-9]{2,5})$/i);
  return m ? `.${m[1].toLowerCase()}` : fallback;
}

// ---------------------------------------------------------------------------
// 1. Mirror remote Supabase images locally and rewrite URLs.
// ---------------------------------------------------------------------------
async function mirrorRemoteImages(characters) {
  const remotePrefix = /^https:\/\/[^/]+\/storage\/v1\/object\/public\/bmo-files(\/.*)$/;
  const downloads = new Map(); // local path -> url
  for (const character of Object.values(characters)) {
    for (const key of ['main']) {
      const match = String(character[key] || '').match(remotePrefix);
      if (match) downloads.set(match[1], character[key]);
    }
    character.gallery = (character.gallery || []).map((url) => {
      const match = String(url).match(remotePrefix);
      if (match) {
        downloads.set(match[1], url);
        return match[1];
      }
      return url;
    });
    const mainMatch = String(character.main || '').match(remotePrefix);
    if (mainMatch) character.main = mainMatch[1];
  }
  let downloaded = 0;
  const entries = [...downloads.entries()];
  await mapLimit(entries, 6, async ([localPath, url]) => {
    const target = path.join(root, 'client/public', localPath.replace(/^\//, ''));
    if (fs.existsSync(target) && fs.statSync(target).size > 0) return;
    const buffer = await fetchBuffer(url);
    if (!buffer?.length) throw new Error(`Could not mirror ${localPath}`);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, buffer);
    downloaded += 1;
  });
  console.log(`[mirror] ${entries.length} remote images (${downloaded} downloaded)`);
}

// ---------------------------------------------------------------------------
// 2. Add more characters.
// ---------------------------------------------------------------------------
const NOTABLE_CHARACTERS = [
  'Fionna', 'Cake', 'Prince Gumball', 'Marshall Lee', 'Flame Prince', 'Lord Monochromicorn',
  'Simon Petrikov', 'NEPTR', 'Stormo', 'Evergreen', 'Bella Noche', 'Canyon', 'Cadebra',
  'Turtle Princess', 'James Baxter', 'Donny', 'Goliad', 'Duke of Nuts', 'Box Prince',
  'Sir Slicer', 'Rattleballs', 'Colonel Candy Corn', 'Earl of Lemongrab', 'Scorcher',
  'Scarlet', 'Breezy', 'Chips', 'Dirt Beer Guy', 'Shoko', 'Magic Man', 'Moe',
  'Moe Giovanni', 'Mr. Cupcake', 'Tiny Manticore', 'Naked Elder', 'Ron James',
  'Sleepy Sam', 'Cosmo', 'Samantha', 'Candy Queen', 'Aunt Lolly', 'Uncle Gumbald',
  'Samantha', 'Brain Beast', 'Key-per', 'Mudscarf', 'Mr. M', 'Nina', 'Colonel Candy Corn',
  'Pajama Princess', 'Skeleton Princess', 'Old Man Prismo', 'The Cube', 'Candy Person',
];

const LOCATION_TITLES = [
  'Land of Ooo', 'Candy Kingdom', 'Tree Fort', 'Ice Kingdom', 'Fire Kingdom', 'Lumpy Space',
  'Nightosphere', 'Wildberry Kingdom', 'Grass Lands', 'Breakfast Kingdom', 'Cloud Kingdom',
  'Slime Kingdom', 'Wizard City', 'Mystery Mountain', 'The Abyss', 'Threshold Kingdom',
  'Goblin Kingdom', 'Crystal Dimension', 'Dead Worlds', 'Jake\'s Tree House',
  'Marceline\'s House', 'The Cave', 'Box Kingdom', 'Water Kingdom', 'Candy Tavern',
  'Spooky Forest', 'Stanley\'s Farm', 'Castle Lemongrab', 'Gumbaldia', 'The Prize',
];

async function addCharacters(characters) {
  const existingSlugs = new Set(Object.keys(characters));
  const existingTitles = new Set(Object.values(characters).map((c) => String(c.title || '').toLowerCase()));
  const targetNew = Math.max(0, TARGET_CHARACTERS - existingSlugs.size);
  if (!targetNew) {
    console.log('[characters] already at target');
    return 0;
  }

  const isValidCandidate = (title) =>
    title && !existingTitles.has(title.toLowerCase()) && !/[()]/.test(title) &&
    !/(disambiguation|list of|category:|adventure time wiki)/i.test(title);

  const chosen = [];
  const chosenTitles = new Set();

  // Notable picks first.
  const notableCandidates = NOTABLE_CHARACTERS.filter(isValidCandidate);
  const notableImages = await queryPageImages(notableCandidates);
  for (const title of notableCandidates) {
    if (chosen.length >= targetNew) break;
    if (!notableImages.has(title)) continue;
    chosen.push({ title, image: notableImages.get(title) });
    chosenTitles.add(title);
  }
  console.log(`[characters] notable candidates with images: ${chosen.length}/${targetNew}`);

  // Fill the rest from Category:Characters, in category order.
  if (chosen.length < targetNew) {
    const members = await categoryMembers(1400);
    const candidates = [];
    for (const title of members) {
      if (chosenTitles.has(title) || !isValidCandidate(title)) continue;
      candidates.push(title);
    }
    const pageImages = await queryPageImages(candidates.slice(0, Math.min(candidates.length, 360)));
    for (const title of candidates) {
      if (chosen.length >= targetNew) break;
      if (chosenTitles.has(title) || !pageImages.has(title)) continue;
      chosen.push({ title, image: pageImages.get(title) });
      chosenTitles.add(title);
    }
  }

  // Fetch intros + download images (a few may fail; pull extras if needed).
  const processed = [];
  const conversions = [];
  let added = 0;
  let idx = 0;
  while (added < targetNew && idx < chosen.length) {
    const batch = chosen.slice(idx, idx + (targetNew - added) + 8);
    idx += batch.length;
    const results = await mapLimit(batch, 4, async (candidate) => {
      try {
        const extract = await fetchIntro(candidate.title);
        if (extract.length < 70) return null;
        let slug = slugify(candidate.title);
        if (!slug) return null;
        let unique = slug;
        let n = 2;
        while (existingSlugs.has(unique)) unique = `${slug}-${n++}`;
        const rawFile = path.join(TMP, `${unique}${extFromUrl(candidate.image)}`);
        if (!fs.existsSync(rawFile)) {
          const buffer = await fetchBuffer(candidate.image);
          if (!buffer?.length) return null;
          fs.writeFileSync(rawFile, buffer);
        }
        return { candidate, slug: unique, extract, rawFile };
      } catch (error) {
        console.warn('[character] skipped', candidate.title, error?.message || error);
        return null;
      }
    });
    for (const item of results) {
      if (!item || added >= targetNew) continue;
      existingSlugs.add(item.slug);
      existingTitles.add(item.candidate.title.toLowerCase());
      const webp = `/wiki/${item.slug}/${item.slug}-main.webp`;
      conversions.push({
        input: item.rawFile,
        output: path.join(PUBLIC_WIKI, item.slug, `${item.slug}-main.webp`),
      });
      characters[item.slug] = {
        title: item.candidate.title,
        extract: item.extract,
        sourceUrl: `https://adventuretime.fandom.com/wiki/${encodeURIComponent(item.candidate.title.replace(/ /g, '_'))}`,
        main: webp,
        gallery: [webp],
      };
      added += 1;
    }
    console.log(`[characters] progress ${existingSlugs.size} total (+${added}/${targetNew})`);
  }

  convertImages(conversions);
  // Verify every converted file exists; drop entries whose image failed.
  for (const item of conversions) {
    if (!fs.existsSync(item.output)) throw new Error(`Missing converted image ${item.output}`);
  }
  return added;
}

// ---------------------------------------------------------------------------
// 3. Locations dataset.
// ---------------------------------------------------------------------------
async function addLocations() {
  const locations = parseLocations();
  const existing = new Set(Object.keys(locations));
  const candidates = LOCATION_TITLES.filter((t) => !existing.has(slugify(t)));
  const images = await queryPageImages(candidates);
  const valid = candidates.filter((t) => images.has(t));
  console.log(`[locations] candidates with images: ${valid.length}/${candidates.length}`);

  const fetched = await mapLimit(valid, 4, async (title) => {
    try {
      const extract = await fetchIntro(title);
      if (extract.length < 70) return null;
      const slug = slugify(title);
      if (!slug || existing.has(slug)) return null;
      const rawFile = path.join(TMP, `loc-${slug}${extFromUrl(images.get(title))}`);
      if (!fs.existsSync(rawFile)) {
        const buffer = await fetchBuffer(images.get(title));
        if (!buffer?.length) return null;
        fs.writeFileSync(rawFile, buffer);
      }
      return { slug, title, extract, rawFile };
    } catch (error) {
      console.warn('[location] skipped', title, error?.message || error);
      return null;
    }
  });

  const conversions = [];
  for (const item of fetched.filter(Boolean)) {
    existing.add(item.slug);
    const image = `/wiki/locations/${item.slug}.webp`;
    conversions.push({
      input: item.rawFile,
      output: path.join(PUBLIC_WIKI, 'locations', `${item.slug}.webp`),
    });
    locations[item.slug] = {
      title: item.title,
      extract: item.extract,
      sourceUrl: `https://adventuretime.fandom.com/wiki/${encodeURIComponent(item.title.replace(/ /g, '_'))}`,
      image,
    };
  }
  convertImages(conversions);
  fs.writeFileSync(
    LOCATIONS_FILE,
    `${LOCATIONS_HEADER}export const WIKI_LOCATIONS: Record<string, WikiLocation> = ${JSON.stringify(locations, null, 2)};\n`,
  );
  console.log(`[locations] wrote ${Object.keys(locations).length} locations`);
  return Object.keys(locations).length;
}

// ---------------------------------------------------------------------------
async function main() {
  const started = Date.now();
  const characters = parseCharacters();
  await mirrorRemoteImages(characters);
  if (!SKIP_CHARACTERS) {
    const added = await addCharacters(characters);
    console.log(`[characters] added ${added}; total ${Object.keys(characters).length}`);
  }
  fs.writeFileSync(
    CONTENT_FILE,
    `${CONTENT_HEADER}export const WIKI_CHARACTERS: Record<string, WikiCharacter> = ${JSON.stringify(characters, null, 2)};\n`,
  );
  const locationCount = await addLocations();
  console.log(
    `[done] characters=${Object.keys(characters).length} locations=${locationCount} in ${((Date.now() - started) / 1000).toFixed(1)}s`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
