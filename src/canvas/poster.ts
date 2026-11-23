import type { Project } from "../data/projects";

const INK = "#0B0D12";
const LIME = "#A6D800";
const PAPER = "#F4F5F1";
const MIST = "#E7EADB";

type Palette = { bg: string; fg: string; accent: string; dot: string };

/* light-first palettes — never a dark slab (the reference is imagery, not dark mode) */
const PALETTES: Palette[] = [
  { bg: LIME, fg: INK, accent: PAPER, dot: "rgba(11,13,18,0.2)" },
  { bg: PAPER, fg: INK, accent: LIME, dot: "rgba(11,13,18,0.14)" },
  { bg: MIST, fg: INK, accent: LIME, dot: "rgba(11,13,18,0.14)" },
];

/**
 * Generated placeholder poster: bright brand-colored field, dot grid, the
 * diagonal bar motif, big initial, index + status. Swapped for real
 * screenshots later.
 */
export function drawPoster(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  p: Project,
  index: number,
) {
  const pal = p.flip ? PALETTES[0] : PALETTES[1 + (index % 2)];

  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, w, h);

  // dot grid
  ctx.fillStyle = pal.dot;
  const gap = Math.max(18, w / 18);
  for (let y = gap / 2; y < h; y += gap)
    for (let x = gap / 2; x < w; x += gap) ctx.fillRect(x - 1, y - 1, 2.5, 2.5);

  // the N-bar motif: a rounded diagonal bar in the accent color
  ctx.save();
  ctx.strokeStyle = pal.accent;
  ctx.globalAlpha = pal.accent === PAPER ? 0.85 : 0.5;
  ctx.lineWidth = Math.max(26, w * 0.09);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(w * (0.3 + (index % 3) * 0.12), h * 0.12);
  ctx.lineTo(w * (0.62 + (index % 3) * 0.1), h * 0.88);
  ctx.stroke();
  ctx.restore();

  // corner triangle
  ctx.fillStyle = pal.accent === LIME ? LIME : INK;
  ctx.beginPath();
  const t = w * 0.14;
  ctx.moveTo(w - t - w * 0.05, h * 0.07);
  ctx.lineTo(w - w * 0.05, h * 0.07);
  ctx.lineTo(w - w * 0.05, h * 0.07 + t);
  ctx.closePath();
  ctx.fill();

  // big initial
  ctx.fillStyle = pal.fg;
  ctx.font = `500 ${h * 0.6}px "Space Grotesk Variable","Space Grotesk",sans-serif`;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(p.title.slice(0, 1), w * 0.07, h * 0.88);

  // index + title line
  ctx.font = `12px "Space Mono",monospace`;
  ctx.fillStyle = pal.fg;
  ctx.globalAlpha = 0.7;
  ctx.fillText(String(index + 1).padStart(2, "0"), w * 0.07, h * 0.13);
  ctx.fillText(p.title.slice(0, 26), w * 0.07 + 30, h * 0.13);
  ctx.globalAlpha = 1;
}
