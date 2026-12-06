// Import a song from a direct audio URL into the local player.
//
// Usage:
//   npm run songs:add -- <direct-audio-url> "<title>" "<artist>"
//
// The file is saved to client/public/songs/extra/ and the manifest is updated,
// so it appears in the BMO Music Player on the next reload. Only use URLs you
// are authorized to download and redistribute.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [, , rawUrl, rawTitle, rawArtist] = process.argv;

if (!rawUrl) {
  console.error('Usage: npm run songs:add -- <direct-audio-url> "<title>" "<artist>"');
  process.exit(1);
}

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..');
const extraDir = path.join(root, 'client', 'public', 'songs', 'extra');
const manifestPath = path.join(extraDir, 'manifest.json');

let url;
try {
  url = new URL(rawUrl);
} catch {
  console.error(`Not a valid URL: ${rawUrl}`);
  process.exit(1);
}

if (!/^https?:$/.test(url.protocol)) {
  console.error('Only http(s) URLs are supported.');
  process.exit(1);
}

const response = await fetch(url, {
  headers: { 'user-agent': 'bmo-robot-song-import/1.0' },
  redirect: 'follow',
});

if (!response.ok) {
  console.error(`Download failed: ${response.status} ${response.statusText}`);
  process.exit(1);
}

const contentType = (response.headers.get('content-type') || '').toLowerCase();
const bytes = Buffer.from(await response.arrayBuffer());

if (bytes.length < 1024) {
  console.error('Downloaded file is too small to be audio; aborting.');
  process.exit(1);
}

const typeToExt = {
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/flac': 'flac',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
};

const urlExt = path.extname(url.pathname).replace('.', '').toLowerCase();
const allowed = new Set(['mp3', 'wav', 'ogg', 'm4a', 'flac']);
const ext = allowed.has(urlExt) ? urlExt : (typeToExt[contentType] || '');

if (!ext) {
  console.error(`Could not determine audio type (content-type: ${contentType || 'unknown'}).`);
  process.exit(1);
}

const title = (rawTitle || path.basename(url.pathname, path.extname(url.pathname)) || 'Untitled').trim();
const artist = (rawArtist || 'Local').trim();
const slug = title
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')
  .slice(0, 80) || 'song';
const fileName = `${slug}.${ext}`;

await mkdir(extraDir, { recursive: true });
await writeFile(path.join(extraDir, fileName), bytes);

let manifest = [];
try {
  const parsed = JSON.parse(await readFile(manifestPath, 'utf8'));
  if (Array.isArray(parsed)) manifest = parsed;
} catch {
  manifest = [];
}

manifest = manifest.filter((entry) => entry && entry.file !== fileName);
manifest.push({ title, artist, file: fileName });
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

console.log(`Saved ${fileName} (${(bytes.length / 1048576).toFixed(1)} MB).`);
console.log('Reload the app, open Music, and the track is in the playlist.');
