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
 * Sharper, smoother option (used for iyawe): dpr 2 records at twice the pixels and shrinks
 * them down, which keeps text crisp; fps sets the frame rate; hold keeps the first view still
 * for that many frames; ease starts and ends the scroll gently; maxBytes and crf set the
 * file budget and the starting quality. virtual: the page's clock only moves when a frame is
 * taken (1/fps per frame), so however slow the screenshots are, the site sees one smooth,
 * unbroken scroll: nothing snaps back, and animations play at their true speed.
 */
const SITES = {
  ibg: { url: 'https://ibgcbc.org', distance: 5200, frames: 170, settle: 5000, poster: 0 },
  auction: { url: 'https://ibgcbc.org/auction', distance: 3600, frames: 150, settle: 6000, poster: 0 },
  iyawe: { url: 'https://www.iyawe.art/en', distance: 7750, frames: 480, settle: 10000, poster: 0, dpr: 2, fps: 30, hold: 27, ease: true, virtual: true, crf: 23, maxBytes: 2_600_000 },
  clothing: { url: 'https://edisonfashion.igbb.workers.dev', distance: 4200, frames: 170, settle: 5000, startY: 260, poster: 0 },
  ituze: { url: 'https://residence-eta.vercel.app', distance: 6000, frames: 180, settle: 30000, poster: 0 },
  burger: { url: 'https://noirgrid-burger.vercel.app', distance: 6000, frames: 180, settle: 20000, poster: 0 },
  noirgrid3d: { url: 'https://noirgrid3d.vercel.app', distance: 5200, frames: 180, settle: 9000, poster: 0 },
  rwanda: { url: 'https://noirgrid-rwanda.vercel.app', distance: 7000, frames: 190, settle: 9000, poster: 0 },
};

/** Put in the page before its own scripts: timers, animation frames and the clock wait for __advance(ms). */
const VIRTUAL_TIME = `(() => {
  let vt = 0;
  const t0 = performance.now();
  const d0 = Date.now();
  performance.now = () => t0 + vt;
  Date.now = () => d0 + vt;
  let frames = [];
  let timers = [];
  let next = 1;
  window.requestAnimationFrame = (cb) => { const id = next++; frames.push({ id, cb }); return id; };
  window.cancelAnimationFrame = (id) => { frames = frames.filter((r) => r.id !== id); };
  const add = (cb, ms, a, every) => { const id = next++; timers.push({ id, at: vt + Math.max(0, +ms || 0), cb, a, every }); return id; };
  window.setTimeout = (cb, ms, ...a) => add(cb, ms, a, 0);
  window.setInterval = (cb, ms, ...a) => add(cb, ms, a, Math.max(1, +ms || 0));
  window.clearTimeout = window.clearInterval = (id) => { timers = timers.filter((t) => t.id !== id); };
  window.__advance = (ms) => {
    const end = vt + ms;
    for (let guard = 0; guard < 5000; guard++) {
      timers.sort((x, y) => x.at - y.at);
      const t = timers[0];
      if (!t || t.at > end) break;
      vt = Math.max(vt, t.at);
      if (t.every) t.at += t.every; else timers.shift();
      try { typeof t.cb === 'function' ? t.cb(...t.a) : (0, eval)(t.cb); } catch (e) { console.error(e); }
    }
    vt = end;
    const due = frames;
    frames = [];
    for (const r of due) try { r.cb(t0 + vt); } catch (e) { console.error(e); }
  };
})();`;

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
  defaultViewport: null,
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
  await page.setViewport({ width: W, height: H, deviceScaleFactor: s.dpr ?? 1 });
  if (s.virtual) await page.evaluateOnNewDocument(VIRTUAL_TIME);
  const tick = (ms) => page.evaluate((m) => window.__advance(m), ms);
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
  if (s.virtual) {
    // let the page's own clock run through the settle time, a frame at a time
    for (let t = 0; t < s.settle; t += 33) {
      await tick(33);
      await sleep(12);
    }
  } else await sleep(s.settle);
  if (s.before) await page.evaluate(s.before);
  await page.mouse.move(W / 2, H / 2);
  if (s.startY) {
    await page.mouse.wheel({ deltaY: s.startY });
    await sleep(1500);
  }

  const n = probe ? 6 : s.frames;
  const hold = probe ? 0 : (s.hold ?? 0);
  const moving = n - hold;
  // how far down the page we should be after frame k of the moving part
  const at = (k) => {
    const t = Math.min(1, k / moving);
    return s.distance * (s.ease ? (1 - Math.cos(Math.PI * t)) / 2 : t);
  };
  for (let i = 0; i < n; i++) {
    await page.screenshot({ path: path.join(dir, `f_${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: s.dpr > 1 ? 92 : 94 });
    const k = i - hold;
    if (k >= 0) await page.mouse.wheel({ deltaY: at(k + 1) - at(k) });
    if (s.virtual) {
      await sleep(8);
      await tick(probe ? 1400 : 1000 / (s.fps ?? FPS));
      await sleep(probe ? 300 : 4);
    } else await sleep(probe ? 1400 : k < 0 ? 1000 / (s.fps ?? FPS) : s.dpr > 1 ? 70 : 45);
  }
  await page.close();
  console.log('  frames:', readdirSync(dir).length, dir);
  }
  if (probe) continue;

  const ff = (a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: 'inherit' });
  const crop = s.crop ? `crop=${W}:${H - s.crop[0] - s.crop[1]}:0:${s.crop[0]},` : '';
  const fps = s.fps ?? FPS;
  const secs = s.frames / fps;
  // fade through the page's paper colour at both ends, so the loop point is a breath rather than a jump
  const fade = `fade=t=in:st=0:d=0.4:color=0xF4F5F1,fade=t=out:st=${(secs - 0.4).toFixed(2)}:d=0.4:color=0xF4F5F1`;
  const mp4 = path.join(OUT, `${id}.mp4`);
  // photo-heavy sites compress worse: step the quality down until the clip is under the cap
  const cap = s.maxBytes ?? MAX_BYTES;
  const first = s.crf ?? 23;
  for (const crf of [first, first + 2, first + 4, first + 6, first + 9, first + 12, first + 15]) {
    const tune = s.dpr > 1 ? ['-tune', 'film', '-x264-params', 'deblock=-1,-1'] : ['-tune', 'animation'];
    const pre = s.dpr > 1 ? 'veryslow' : 'slow';
    ff(['-framerate', String(fps), '-i', path.join(dir, 'f_%04d.jpg'), '-vf', `${crop}scale=1280:826:flags=lanczos,${fade}`, '-c:v', 'libx264', '-preset', pre, ...tune, '-crf', String(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', mp4]);
    const size = statSync(mp4).size;
    console.log(`  crf ${crf}: ${(size / 1000).toFixed(0)} kB`);
    if (size <= cap) break;
  }
  const still = path.join(dir, `f_${String(s.poster ?? 0).padStart(4, '0')}.jpg`);
  ff(['-i', still, '-vf', `${crop}scale=1280:826:flags=lanczos`, '-q:v', '2', path.join(OUT, `${id}.jpg`)]);
  ff(['-i', still, '-vf', `${crop}scale=480:310:flags=lanczos`, '-q:v', '5', path.join(OUT, `${id}-s.jpg`)]);
  console.log('  wrote', `${id}.mp4`, `${id}.jpg`, `${id}-s.jpg`);
}

await browser?.close();
