/**
 * Records the live project sites for the Work section.
 *
 *   node tools/capture.mjs            all projects
 *   node tools/capture.mjs ibg iyawe  only these
 *   node tools/capture.mjs ibg --probe   just save a few frames to look at (no video)
 *   node tools/capture.mjs ibg --encode  re-encode from the frames of the last recording
 *
 * Needs Google Chrome and ffmpeg on this machine. Nothing here ships with the site;
 * the results land in public/work/ as <id>.mp4 (looping preview), <id>.jpg (poster)
 * and <id>-s.jpg (small still).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(existsSync);
const OUT = path.resolve('public/work');
const W = 1280;
const H = 826; // the tile ratio, 1.55 : 1
const FPS = 20;

/**
 * distance: how far to scroll, px.  frames: length of the clip.  settle: ms to wait after load.
 * startY: scroll here first (px).   crop: [top, bottom] px cut from each frame before scaling.
 * poster: which frame becomes the still. before: runs in the page once it has loaded.
 */
const SITES = {
  ibg: { url: 'https://ibgcbc.org', distance: 5200, frames: 170, settle: 5000, poster: 0 },
  auction: { url: 'https://ibgcbc.org/auction', distance: 3600, frames: 150, settle: 6000, poster: 0 },
  iyawe: { url: 'https://iyawe-demo.vercel.app', distance: 4200, frames: 170, settle: 9000, poster: 0 },
  clothing: { url: 'https://edisonfashion.igbb.workers.dev', distance: 4200, frames: 170, settle: 5000, startY: 260, poster: 0 },
  ituze: { url: 'https://residence-eta.vercel.app', distance: 6000, frames: 180, settle: 30000, poster: 0 },
  burger: { url: 'https://noirgrid-burger.vercel.app', distance: 6000, frames: 180, settle: 20000, poster: 0 },
  noirgrid3d: { url: 'https://noirgrid3d.vercel.app', distance: 5200, frames: 180, settle: 9000, poster: 0 },
  rwanda: { url: 'https://noirgrid-rwanda.vercel.app', distance: 7000, frames: 190, settle: 9000, poster: 0 },
};

const args = process.argv.slice(2);
const probe = args.includes('--probe');
const headed = args.includes('--headed');
const encodeOnly = args.includes('--encode');
/** a preview should cost a visitor well under a megabyte */
const MAX_BYTES = 1_300_000;
const ids = args.filter((a) => !a.startsWith('--'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = encodeOnly
  ? null
  : await puppeteer.launch({
  executablePath: CHROME,
  headless: !headed,
  defaultViewport: { width: W, height: H, deviceScaleFactor: 1 },
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--hide-scrollbars', '--mute-audio', `--window-size=${W},${H + 90}`, '--window-position=40,40'],
});

for (const id of ids.length ? ids : Object.keys(SITES)) {
  const s = SITES[id];
  if (!s) {
    console.log('unknown project', id);
    continue;
  }
  const dir = path.join(tmpdir(), 'ng-capture', id);
  mkdirSync(OUT, { recursive: true });
  if (!encodeOnly) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });

  const page = await browser.newPage();
  console.log(id, '→', s.url);
  let ok = false;
  for (let attempt = 0; attempt < 4 && !ok; attempt++) {
    ok = await page
      .goto(s.url, { waitUntil: 'networkidle2', timeout: 90000 })
      .then((r) => !!r && r.ok())
      .catch((e) => (console.log('  load:', e.message), /timeout/i.test(e.message) && !page.url().startsWith('chrome-error')));
    if (!ok) await sleep(4000);
  }
  if (!ok) {
    console.log('  could not load, skipped');
    await page.close();
    continue;
  }
  await sleep(s.settle);
  if (s.before) await page.evaluate(s.before);
  await page.mouse.move(W / 2, H / 2);
  if (s.startY) {
    await page.mouse.wheel({ deltaY: s.startY });
    await sleep(1500);
  }

  const n = probe ? 6 : s.frames;
  const step = s.distance / (probe ? 5 : s.frames);
  for (let i = 0; i < n; i++) {
    await page.screenshot({ path: path.join(dir, `f_${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 94 });
    await page.mouse.wheel({ deltaY: step });
    await sleep(probe ? 1400 : 45);
  }
  await page.close();
  console.log('  frames:', readdirSync(dir).length, dir);
  }
  if (probe) continue;

  const ff = (a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: 'inherit' });
  const crop = s.crop ? `crop=${W}:${H - s.crop[0] - s.crop[1]}:0:${s.crop[0]},` : '';
  const secs = s.frames / FPS;
  // fade through the page's paper colour at both ends, so the loop point is a breath rather than a jump
  const fade = `fade=t=in:st=0:d=0.4:color=0xF4F5F1,fade=t=out:st=${(secs - 0.4).toFixed(2)}:d=0.4:color=0xF4F5F1`;
  const mp4 = path.join(OUT, `${id}.mp4`);
  // photo-heavy sites compress worse: step the quality down until the clip is under the cap
  for (const crf of [23, 26, 29, 32, 35, 38]) {
    ff(['-framerate', String(FPS), '-i', path.join(dir, 'f_%04d.jpg'), '-vf', `${crop}scale=1280:826:flags=lanczos,${fade}`, '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', mp4]);
    const size = statSync(mp4).size;
    console.log(`  crf ${crf}: ${(size / 1000).toFixed(0)} kB`);
    if (size <= MAX_BYTES) break;
  }
  const still = path.join(dir, `f_${String(s.poster ?? 0).padStart(4, '0')}.jpg`);
  ff(['-i', still, '-vf', `${crop}scale=1280:826:flags=lanczos`, '-q:v', '2', path.join(OUT, `${id}.jpg`)]);
  ff(['-i', still, '-vf', `${crop}scale=480:310:flags=lanczos`, '-q:v', '5', path.join(OUT, `${id}-s.jpg`)]);
  console.log('  wrote', `${id}.mp4`, `${id}.jpg`, `${id}-s.jpg`);
}

await browser?.close();
