// Pre-generate BMO narration for every wiki episode (Fish Audio, BMO voice).
//
//   $env:FISH_API_KEY = "..."        # required, never committed
//   node scripts/gen-episode-voices.mjs
//   node scripts/gen-episode-voices.mjs --season=1
//   node scripts/gen-episode-voices.mjs --limit=5
//   node scripts/gen-episode-voices.mjs --force
//
// Writes client/public/voice/episode/ep-<season>-<title-slug>.mp3 and refreshes
// client/public/episode-audio.json + client/src/lib/wiki-episode-audio.ts.
// The site checks these files first, so pressing "Hear BMO" on an episode is
// instant instead of waiting for live text-to-speech.
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import dotenv from 'dotenv';

dotenv.config({ path: new URL('../.env', import.meta.url) });

const KEY = process.env.FISH_API_KEY;
if (!KEY) {
  console.error('Missing FISH_API_KEY env var.');
  process.exit(1);
}
const VOICE_ID = process.env.FISH_VOICE_ID || '94b4570683534e37993fdffbd47d084b';
const BITRATE = Number(process.env.EPISODE_BITRATE || 64);
const OUT = new URL('../client/public/voice/episode/', import.meta.url);
const WIKI = new URL('../client/public/wiki-episodes.json', import.meta.url);
const AUDIO_JSON = new URL('../client/public/episode-audio.json', import.meta.url);
const AUDIO_TS = new URL('../client/src/lib/wiki-episode-audio.ts', import.meta.url);

const args = new Set(process.argv.slice(2));
const FORCE = args.has('--force');
const LIMIT = Number([...args].find((a) => a.startsWith('--limit='))?.split('=')[1] || 0);
const SEASON = Number([...args].find((a) => a.startsWith('--season='))?.split('=')[1] || 0);

function slug(value) {
  return String(value || 'episode')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function episodeText(ep) {
  const title = ep.title || 'Untitled episode';
  return `${title}. Season ${ep.season}, episode ${ep.episode ?? 'unknown'}. Aired ${ep.airDate || 'unknown date'}. ${ep.summary || ''}`;
}

// Same sentence-aware chunking the client uses for live speech, so a long
// summary never exceeds Fish Audio's per-request text limit.
function splitForSpeech(text, max = 400) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= max) return [clean];
  const pieces = [];
  let buffer = '';
  for (const sentence of clean.split(/(?<=[.!?؟])\s+/)) {
    if (buffer && `${buffer} ${sentence}`.length > max) {
      pieces.push(buffer);
      buffer = sentence;
    } else {
      buffer = `${buffer} ${sentence}`.trim();
    }
  }
  if (buffer) pieces.push(buffer);
  return pieces.flatMap((piece) =>
    piece.length > max ? (piece.match(new RegExp(`.{1,${max}}`, 'g')) ?? [piece]) : [piece],
  );
}

async function exists(name) {
  try {
    return (await stat(new URL(`${name}.mp3`, OUT))).size > 0;
  } catch {
    return false;
  }
}

async function gen(text) {
  const res = await fetch('https://api.fish.audio/v1/tts', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${KEY}`,
      'Content-Type': 'application/json',
      model: 's2.1-pro-free',
    },
    body: JSON.stringify({
      text,
      reference_id: VOICE_ID,
      format: 'mp3',
      mp3_bitrate: BITRATE,
      latency: 'normal',
      temperature: 0.75,
      top_p: 0.75,
      prosody: { speed: 1.1 },
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Fish Audio HTTP ${res.status}${detail ? `: ${detail.slice(0, 200)}` : ''}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (!buf.length) throw new Error('empty audio response');
  return buf;
}

async function one(name, text) {
  if (!FORCE && (await exists(name))) {
    console.log(`${name} ... exists, skip`);
    return false;
  }
  const chunks = splitForSpeech(text);
  process.stdout.write(`${name} ... ${chunks.length} chunk(s) `);
  const parts = [];
  for (const chunk of chunks) {
    let lastError;
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      try {
        // Narration is calmer than chat replies; keep the delivery consistent.
        parts.push(await gen(`[soft tone] ${chunk}`));
        lastError = null;
        break;
      } catch (error) {
        lastError = error;
        if (attempt === 4) break;
        const wait = 1500 * attempt;
        process.stdout.write(`retry ${attempt} (${error.message}) `);
        await new Promise((r) => setTimeout(r, wait));
      }
    }
    if (lastError) throw lastError;
    await new Promise((r) => setTimeout(r, 350));
  }
  const buf = Buffer.concat(parts);
  await writeFile(new URL(`${name}.mp3`, OUT), buf);
  console.log(`${(buf.length / 1024).toFixed(0)}kb`);
  return true;
}

const wiki = JSON.parse(await readFile(WIKI, 'utf8')).episodes;
let episodes = wiki;
if (SEASON) episodes = episodes.filter((ep) => ep.season === SEASON);
if (LIMIT) episodes = episodes.slice(0, LIMIT);

await mkdir(OUT, { recursive: true });

let made = 0;
let failed = 0;
let bytes = 0;
for (const ep of episodes) {
  const key = `ep-s${ep.season}-${slug(ep.title)}`;
  try {
    if (await one(key, episodeText(ep))) {
      made += 1;
      bytes += (await stat(new URL(`${key}.mp3`, OUT))).size;
    }
  } catch (error) {
    failed += 1;
    console.error(`\n  FAILED ${key}: ${error.message}`);
  }
}

console.log(`\ngenerated ${made}; failed ${failed}; ${(bytes / 1024 / 1024).toFixed(1)} MB this run`);

// Rebuild the lookup from what is actually on disk so partial runs stay correct.
const files = new Set();
for (const ep of wiki) files.add(`ep-s${ep.season}-${slug(ep.title)}`);
const images = {};
for (const name of files) {
  if (await exists(name)) images[name] = `/voice/episode/${name}.mp3`;
}

await writeFile(
  AUDIO_JSON,
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      source: 'Fish Audio BMO voice, pre-generated episode narration',
      episodes: images,
    },
    null,
    2,
  ) + '\n',
);

const ts = `// Generated by scripts/gen-episode-voices.mjs. Do not edit by hand.
import type { WikiEpisode } from './wiki-episodes';

const AUDIO: Record<string, string> = ${JSON.stringify(images, null, 2)};

export function episodeAudioKey(ep: Pick<WikiEpisode, 'season' | 'title'>): string {
  const slug = String(ep.title || 'episode')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return \`ep-s\${ep.season}-\${slug}\`;
}

export function getEpisodeAudio(ep: Pick<WikiEpisode, 'season' | 'title'>): string {
  return AUDIO[episodeAudioKey(ep)] || '';
}
`;
await writeFile(AUDIO_TS, ts);
console.log(`lookup now has ${Object.keys(images).length}/${wiki.length} episodes`);
