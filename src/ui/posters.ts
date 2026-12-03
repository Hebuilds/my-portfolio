import { brand } from '../core/theme';
import type { Project } from '../site';

/**
 * Placeholder artwork, drawn on a 2D canvas until a real screenshot is added
 * for a project (see `image` in src/site.ts). Plain canvas work: no 3D needed,
 * so these are on screen as soon as the page is.
 */

export const POSTER = { w: 1240, h: 800 };
const INK = '#0B0D12';
const FONT = '"Space Grotesk", ui-sans-serif, system-ui, sans-serif';
const MONO = '"Space Mono", ui-monospace, monospace';

function ticks(ctx: CanvasRenderingContext2D, w: number, h: number, step: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = step; x < w; x += step)
    for (let y = step; y < h; y += step) {
      ctx.moveTo(x - 7, y);
      ctx.lineTo(x + 7, y);
      ctx.moveTo(x, y - 7);
      ctx.lineTo(x, y + 7);
    }
  ctx.stroke();
}

/** The three shapes of the N-mark, scaled into a box. */
function mark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, bar: string, corner: string) {
  const u = size / 100;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = bar;
  ctx.lineWidth = 22 * u;
  ctx.beginPath();
  ctx.moveTo(22 * u, 16 * u);
  ctx.lineTo(78 * u, 84 * u);
  ctx.stroke();
  const tri = (pts: number[], fill: string) => {
    ctx.fillStyle = ctx.strokeStyle = fill;
    ctx.lineWidth = 7 * u;
    ctx.beginPath();
    ctx.moveTo(pts[0] * u, pts[1] * u);
    ctx.lineTo(pts[2] * u, pts[3] * u);
    ctx.lineTo(pts[4] * u, pts[5] * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  tri([8, 66, 8, 92, 32, 92], bar);
  tri([67, 8, 93, 8, 93, 34], corner);
  ctx.restore();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (line && ctx.measureText(next).width > max) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export function drawPoster(canvas: HTMLCanvasElement, p: Project, index: number) {
  const { w, h } = POSTER;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const lime = p.tone === 'lime';
  const bg = lime ? brand.lime : p.tone === 'white' ? brand.card : brand.mist;
  const ink = lime ? INK : brand.ink;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // the grid the studio is named after
  ctx.globalAlpha = lime ? 0.22 : 0.14;
  ticks(ctx, w, h, 155, ink);
  // a large, quiet N-mark behind the title
  ctx.globalAlpha = lime ? 0.1 : 0.055;
  mark(ctx, w - 640, 70, 620, ink, ink);
  ctx.globalAlpha = 1;
  mark(ctx, w - 132, 62, 70, ink, lime ? INK : brand.lime);

  ctx.fillStyle = ink;
  ctx.textBaseline = 'alphabetic';
  ctx.font = `400 30px ${MONO}`;
  ctx.fillText(String(index + 1).padStart(2, '0'), 62, 100);
  ctx.globalAlpha = 0.62;
  ctx.fillText('PREVIEW SOON', 140, 100);
  ctx.globalAlpha = 1;

  // title: as large as two lines allow
  let size = 148;
  let lines: string[] = [];
  for (; size >= 72; size -= 6) {
    ctx.font = `500 ${size}px ${FONT}`;
    ctx.letterSpacing = `${-size * 0.035}px`;
    lines = wrap(ctx, p.title, w - 124);
    if (lines.length <= 2) break;
  }
  const lh = size * 0.94;
  lines.forEach((l, i) => ctx.fillText(l, 58, h - 70 - (lines.length - 1 - i) * lh));
  ctx.letterSpacing = '0px';
}

/** The panel behind the request form: the same lime field, squarer and quieter. */
export function drawPanel(canvas: HTMLCanvasElement) {
  const s = 1400;
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = brand.lime;
  ctx.fillRect(0, 0, s, s);
  ctx.globalAlpha = 0.16;
  ticks(ctx, s, s, 100, INK);
  ctx.globalAlpha = 0.06;
  mark(ctx, s - 760, s - 700, 820, INK, INK);
  ctx.globalAlpha = 1;
}

/** The request banner: lime, with the tick grid and the mark for the water to drag around. */
export function drawBanner(canvas: HTMLCanvasElement) {
  const w = 1600;
  const h = 800;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = brand.lime;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 0.24;
  ticks(ctx, w, h, 100, INK);
  ctx.globalAlpha = 0.085;
  mark(ctx, -90, -60, 620, INK, INK);
  mark(ctx, w - 560, h - 520, 620, INK, INK);
  ctx.globalAlpha = 1;
}
