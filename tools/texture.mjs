/**
 * Makes the crumpled-paper tiles the colour bands are printed on.
 *
 *   node tools/texture.mjs
 *
 * Writes public/tex/lime.webp, ink.webp and paper.webp: seamless 640 px tiles,
 * each already in its colour (no blending needed in the browser, which keeps
 * scrolling cheap on phones). Needs ffmpeg for the PNG → WebP step.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';

const N = 640;

// ---- crumpled paper: flat facets with straight creases between them --------
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
/** A layer of facets: random points, each owning the pixels nearest to it, each tilted its own way. */
function facets(count, seed) {
  const r = rng(seed);
  const pts = Array.from({ length: count }, () => ({ x: r() * N, y: r() * N, tilt: r() * 2 - 1, ax: r() * 2 - 1, ay: r() * 2 - 1 }));
  const size = N / Math.sqrt(count);
  return (x, y) => {
    let d1 = Infinity;
    let d2 = Infinity;
    let best = pts[0];
    let bx = 0;
    let by = 0;
    for (const p of pts) {
      // the tile repeats, so distances wrap around its edges
      let dx = x - p.x;
      let dy = y - p.y;
      if (dx > N / 2) dx -= N;
      else if (dx < -N / 2) dx += N;
      if (dy > N / 2) dy -= N;
      else if (dy < -N / 2) dy += N;
      const d = dx * dx + dy * dy;
      if (d < d1) {
        d2 = d1;
        d1 = d;
        best = p;
        bx = dx;
        by = dy;
      } else if (d < d2) d2 = d;
    }
    const edge = (Math.sqrt(d2) - Math.sqrt(d1)) / 2; // px from the nearest crease
    // each facet is a tilted plane: one tone, with a slow slope across it
    const plane = best.tilt * 0.75 + ((bx * best.ax + by * best.ay) / size) * 0.45;
    return { plane, edge };
  };
}
const big = facets(22, 9001);
const mid = facets(70, 4242);
const fine = facets(260, 1717);
const tooth = rng(5);

const shade = new Float32Array(N * N);
let span = 0;
for (let y = 0; y < N; y++)
  for (let x = 0; x < N; x++) {
    const a = big(x, y);
    const b = mid(x, y);
    const c = fine(x, y);
    let s = a.plane * 0.55 + b.plane * 0.3 + c.plane * 0.1;
    // a crease is a thin dark line with a lit lip beside it
    for (const [f, w] of [[a, 1], [b, 0.6], [c, 0.22]]) s += w * (-0.55 * Math.exp(-f.edge / 0.9) + 0.3 * Math.exp(-((f.edge - 2.2) ** 2) / 3));
    s += (tooth() - 0.5) * 0.06; // paper tooth
    shade[y * N + x] = s;
    span = Math.max(span, Math.abs(s));
  }
span *= 0.8;

// ---- PNG writer -------------------------------------------------------------
const crcTable = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
const crc = (buf) => {
  let c = -1;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
};
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const sum = Buffer.alloc(4);
  sum.writeUInt32BE(crc(body));
  return Buffer.concat([len, body, sum]);
}
function png(rgb) {
  const raw = Buffer.alloc((N * 3 + 1) * N);
  for (let y = 0; y < N; y++) rgb.copy(raw, y * (N * 3 + 1) + 1, y * N * 3, (y + 1) * N * 3);
  const head = Buffer.alloc(13);
  head.writeUInt32BE(N, 0);
  head.writeUInt32BE(N, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// ---- one tile per band colour ----------------------------------------------
const tiles = {
  // [r, g, b], how strongly light and shadow show
  lime: { c: [166, 216, 0], light: 0.1, dark: 0.13 },
  ink: { c: [11, 13, 18], light: 0.9, dark: 0.35 },
  paper: { c: [244, 245, 241], light: 0.03, dark: 0.085 },
};
const out = path.resolve('public/tex');
const tmp = path.join(tmpdir(), 'ng-tex');
mkdirSync(out, { recursive: true });
mkdirSync(tmp, { recursive: true });
for (const [name, t] of Object.entries(tiles)) {
  const rgb = Buffer.alloc(N * N * 3);
  for (let i = 0; i < N * N; i++) {
    const s = Math.max(-1, Math.min(1, shade[i] / span)); // -1..1
    const k = s > 0 ? 1 + s * t.light : 1 + s * t.dark;
    // ink is too dark to scale: lift it instead, so creases catch a little light
    for (let ch = 0; ch < 3; ch++) {
      const v = name === 'ink' ? t.c[ch] + Math.max(0, s) * 22 * t.light - Math.max(0, -s) * 8 * t.dark : t.c[ch] * k;
      rgb[i * 3 + ch] = Math.max(0, Math.min(255, Math.round(v)));
    }
  }
  const file = path.join(tmp, `${name}.png`);
  writeFileSync(file, png(rgb));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-quality', '82', path.join(out, `${name}.webp`)]);
  console.log('wrote', `public/tex/${name}.webp`);
}
rmSync(tmp, { recursive: true, force: true });
