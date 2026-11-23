import type { Project } from "../data/projects";

const INK = "#0B0D12";
const LIME = "#A6D800";
const PAPER = "#F4F5F1";

/**
 * Generated placeholder poster for a project: brand-colored field, dot grid,
 * big initial, index + status. Swapped for real screenshots later.
 */
export function drawPoster(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  p: Project,
  index: number,
) {
  const bg = p.flip ? LIME : INK;
  const fg = p.flip ? INK : PAPER;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // dot grid
  ctx.fillStyle = p.flip ? "rgba(11,13,18,0.18)" : "rgba(244,245,241,0.12)";
  const gap = Math.max(18, w / 18);
  for (let y = gap / 2; y < h; y += gap)
    for (let x = gap / 2; x < w; x += gap) ctx.fillRect(x - 1, y - 1, 2.5, 2.5);

  // corner triangle (the mark's accent)
  ctx.fillStyle = p.flip ? INK : LIME;
  ctx.beginPath();
  const t = w * 0.16;
  ctx.moveTo(w - t - w * 0.06, h * 0.08);
  ctx.lineTo(w - w * 0.06, h * 0.08);
  ctx.lineTo(w - w * 0.06, h * 0.08 + t);
  ctx.closePath();
  ctx.fill();

  // big initial
  ctx.fillStyle = fg;
  ctx.font = `500 ${h * 0.62}px "Space Grotesk Variable","Space Grotesk",sans-serif`;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(p.title.slice(0, 1), w * 0.07, h * 0.88);

  // index + title line
  ctx.font = `12px "Space Mono",monospace`;
  ctx.fillStyle = p.flip ? "rgba(11,13,18,0.75)" : "rgba(244,245,241,0.75)";
  ctx.fillText(String(index + 1).padStart(2, "0"), w * 0.07, h * 0.14);
  ctx.fillText(p.title.slice(0, 26), w * 0.07 + 30, h * 0.14);
}
