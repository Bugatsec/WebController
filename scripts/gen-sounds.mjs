// Rebuilds sounds/sounds.json from the audio files in /sounds.
// Existing display names are kept; new files get a name made from the filename.
// Run after adding or removing a sound:  npm run sounds
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';

const dir = new URL('../sounds/', import.meta.url);
const manifest = new URL('sounds.json', dir);
const exts = /\.(mp3|wav|ogg|m4a|aac|flac|mp4)$/i;

const old = existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')) : [];
const names = new Map(old.map((s) => [s.file, s.name]));

const pretty = (file) =>
  file.replace(exts, '').replace(/[-_]+/g, ' ').trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());

const list = readdirSync(dir)
  .filter((f) => exts.test(f))
  .sort((a, b) => a.localeCompare(b))
  .map((file) => ({ file, name: names.get(file) || pretty(file) }));

writeFileSync(manifest, JSON.stringify(list, null, 2) + '\n');
console.log(`sounds.json updated: ${list.length} sounds`);
