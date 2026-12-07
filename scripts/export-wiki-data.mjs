// Export the Adventure Time wiki data to machine-readable JSON files.
// Every AI agent, search engine or researcher can fetch these static files.
import fs from 'fs';
import path from 'path';

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

// --- Characters -------------------------------------------------------------
const charSource = read('client/src/lib/wiki-content.ts');
let charBody = charSource.slice(charSource.indexOf('export const WIKI_CHARACTERS'));
charBody = charBody
  .replace(/^export const WIKI_CHARACTERS: Record<string, WikiCharacter> = /, '')
  .replace(/;\s*$/, '')
  .replace(/,\s*([}\]])/g, '$1');
const characters = JSON.parse(charBody);

// --- Episodes ---------------------------------------------------------------
const epSource = read('client/src/lib/wiki-episodes.ts');
const epStart = epSource.indexOf('export const WIKI_EPISODES');
const epArrayStart = epSource.indexOf('= [', epStart) + 2;
const epArrayEnd = epSource.lastIndexOf(']');
const episodes = JSON.parse(epSource.slice(epArrayStart, epArrayEnd + 1));

// --- Output -----------------------------------------------------------------
const site = {
  name: 'BMO Robot - Adventure Time Wiki',
  url: 'https://bmo-robot.vercel.app/',
  description:
    'Adventure Time fan archive with 80 image-backed characters and a full episode guide for seasons 1-10.',
  language: ['en', 'ar'],
  license: 'Fan project. Character and episode facts sourced from the Adventure Time Wiki (CC BY-SA).',
};

const characterIndex = Object.entries(characters).map(([slug, char]) => ({
  type: 'character',
  slug,
  name: char.title || slug,
  url: `${site.url}#wiki`,
  summary: char.extract || '',
  image: char.main || '',
}));

const episodeIndex = episodes.map((ep) => ({
  type: 'episode',
  id: `S${ep.season}E${ep.episode ?? '?'}`,
  season: ep.season,
  episode: ep.episode,
  episodeOverall: ep.episodeOverall,
  title: ep.title,
  airDate: ep.airDate,
  productionCode: ep.prodCode,
  summary: ep.summary,
  url: `${site.url}#information`,
}));

const full = {
  site,
  generatedAt: new Date().toISOString(),
  counts: {
    characters: characterIndex.length,
    episodes: episodeIndex.length,
    seasons: Array.from(new Set(episodes.map((e) => e.season))).length,
  },
  characters,
  episodes,
};

const searchIndex = {
  site,
  counts: { entries: characterIndex.length + episodeIndex.length },
  entries: [...characterIndex, ...episodeIndex],
};

const publicDir = path.join(root, 'client/public');
fs.mkdirSync(publicDir, { recursive: true });
const write = (name, value) =>
  fs.writeFileSync(path.join(publicDir, name), JSON.stringify(value, null, 2) + '\n');

write('wiki-data.json', full);
write('wiki-characters.json', { site, characters });
write('wiki-episodes.json', { site, episodes });
write('wiki-search-index.json', searchIndex);

console.log(
  `[wiki-data] wrote ${characterIndex.length} characters and ${episodeIndex.length} episodes to client/public`
);
