/**
 * Makes the light WebP copies of the pictures in public/work, which are what the pages show.
 *
 *   node tools/webp.mjs          every picture whose WebP is missing or older than its JPEG
 *   node tools/webp.mjs --all    remake them all
 *
 * Run it after tools/capture.mjs or tools/stills.mjs. The JPEGs stay: link previews
 * (WhatsApp, Instagram, Facebook) use the poster JPEG, and they are the source for these.
 * Needs ffmpeg on this machine. Nothing here ships with the site; the .webp files do.
 *
 *   <id>.jpg      poster, 1280 px   → quality 82
 *   <id>-b/-c.jpg stills, 800 px    → quality 80
 *   <id>-s.jpg    thumbs, 480 px    → quality 78
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const DIR = path.resolve('public/work');
const all = process.argv.includes('--all');
let before = 0;
let after = 0;
for (const name of readdirSync(DIR).filter((f) => f.endsWith('.jpg'))) {
  const jpg = path.join(DIR, name);
  const webp = jpg.replace(/[.]jpg$/, '.webp');
  if (!all && existsSync(webp) && statSync(webp).mtimeMs >= statSync(jpg).mtimeMs) continue;
  const quality = /-s[.]jpg$/.test(name) ? 78 : /-[bc][.]jpg$/.test(name) ? 80 : 82;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', jpg, '-c:v', 'libwebp', '-quality', String(quality), '-compression_level', '6', '-preset', 'picture', webp]);
  before += statSync(jpg).size;
  after += statSync(webp).size;
  console.log(`${name.padEnd(20)} ${(statSync(jpg).size / 1000).toFixed(0).padStart(4)} kB → ${(statSync(webp).size / 1000).toFixed(0).padStart(4)} kB`);
}
if (before) console.log(`total ${(before / 1000).toFixed(0)} kB → ${(after / 1000).toFixed(0)} kB`);
else console.log('all WebP copies are up to date');
