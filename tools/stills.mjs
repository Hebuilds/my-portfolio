/**
 * Cuts the still pictures the site needs out of a project's recording.
 *
 *   node tools/stills.mjs                 two extra stills for every recording in public/work
 *   node tools/stills.mjs ibg ituze       only these
 *   node tools/stills.mjs ibg --poster    also remake the poster and thumb from the first frame
 *
 * Use --poster after dropping in your own video: put it at public/work/<id>.mp4 and run this.
 * Needs ffmpeg on this machine. Nothing here ships with the site.
 * Then run `node tools/webp.mjs` for the light WebP copies the pages show.
 *
 *   <id>-b.jpg, <id>-c.jpg   800 px stills from one third and two thirds of the way through
 *   <id>.jpg, <id>-s.jpg     (with --poster) the first frame at 1280 px and 480 px
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

const DIR = path.resolve('public/work');
const args = process.argv.slice(2);
const poster = args.includes('--poster');
const asked = args.filter((a) => !a.startsWith('--'));
const ids = asked.length ? asked : readdirSync(DIR).filter((f) => f.endsWith('.mp4')).map((f) => f.slice(0, -4));

/** where a recording's own two stills come from, when one third / two thirds lands on a weak frame */
const at = { noirly: { c: 0.53 } }; // the bottle standing in for the I of its name

const run = (list) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...list]);
const seconds = (file) =>
  parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString()) || 9;

for (const id of ids) {
  const video = path.join(DIR, `${id}.mp4`);
  if (!existsSync(video)) {
    console.log(`skip ${id}: no ${id}.mp4 in public/work`);
    continue;
  }
  const length = seconds(video);
  const frame = (at, width, name) =>
    run(['-ss', (length * at).toFixed(2), '-i', video, '-frames:v', '1', '-vf', `scale=${width}:-2`, '-q:v', '4', path.join(DIR, name)]);
  frame(at[id]?.b ?? 0.35, 800, `${id}-b.jpg`);
  frame(at[id]?.c ?? 0.7, 800, `${id}-c.jpg`);
  if (poster) {
    frame(0, 1280, `${id}.jpg`);
    frame(0, 480, `${id}-s.jpg`);
  }
  console.log(`${id}: stills written${poster ? ' (poster and thumb too)' : ''}`);
}
