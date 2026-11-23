import { gridBus, type GridEvent } from "../lib/gridBus";
import { reducedMotion } from "../lib/motion";

/**
 * The living half of the split: a field of square dots in which the N-mark
 * geometry glows. Water ripples follow the pointer; focus/typing on the desk
 * raises a global excitement level; submit streams the dots away and reforms.
 * Canvas-2D, ~1.4k dots, pauses offscreen.
 */

type Dot = {
  x: number; // base position, CSS px
  y: number;
  kind: 0 | 1 | 2; // 0 field, 1 ink mark, 2 lime triangle
  seed: number;
};

type Ripple = { x: number; y: number; start: number };

const SPACING = 26;
const INK = "11,13,18";
const PAPER = "244,245,241";
const LIME = "166,216,0";

// --- N-mark geometry in normalized 0..1 coords (matches NMark.tsx) ---
function distToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  let t = len2 > 0 ? ((px - x1) * dx + (py - y1) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function inTriangle(px: number, py: number, a: number[], b: number[], c: number[]) {
  const s1 = (b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0]);
  const s2 = (c[0] - b[0]) * (py - b[1]) - (c[1] - b[1]) * (px - b[0]);
  const s3 = (a[0] - c[0]) * (py - c[1]) - (a[1] - c[1]) * (px - c[0]);
  return (s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0);
}

function markKind(nx: number, ny: number): 0 | 1 | 2 {
  if (inTriangle(nx, ny, [0.67, 0.08], [0.93, 0.08], [0.93, 0.34])) return 2;
  if (distToSegment(nx, ny, 0.22, 0.16, 0.78, 0.84) < 0.115) return 1;
  if (inTriangle(nx, ny, [0.08, 0.66], [0.08, 0.92], [0.32, 0.92])) return 1;
  return 0;
}

export class ReactiveGrid {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dots: Dot[] = [];
  private ripples: Ripple[] = [];
  private dpr = Math.min(2, window.devicePixelRatio || 1);
  private raf = 0;
  private running = false;
  private visible = false;
  private w = 0;
  private h = 0;
  private excite = 0;
  private exciteTarget = 0;
  private sendAt = -1;
  private lastRippleAt = 0;
  private offBus: () => void;
  private ro: ResizeObserver;
  private io: IntersectionObserver;
  private isStatic = reducedMotion();

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no 2d context");
    this.ctx = ctx;

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas.parentElement ?? canvas);
    this.resize();

    this.io = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      if (this.visible) this.start();
      else this.stop();
    });
    this.io.observe(canvas);

    canvas.addEventListener("pointermove", this.onPointer, { passive: true });
    canvas.addEventListener("pointerdown", this.onPointer, { passive: true });
    this.offBus = gridBus.on(this.onBus);

    if (this.isStatic) this.drawStatic();
  }

  destroy() {
    this.stop();
    this.ro.disconnect();
    this.io.disconnect();
    this.canvas.removeEventListener("pointermove", this.onPointer);
    this.canvas.removeEventListener("pointerdown", this.onPointer);
    this.offBus();
  }

  private onBus = (e: GridEvent) => {
    switch (e.type) {
      case "excite":
        this.exciteTarget = Math.min(1, Math.max(this.exciteTarget, e.amount));
        break;
      case "calm":
        this.exciteTarget = 0;
        break;
      case "pulse":
        this.ripples.push({
          x: this.w / 2,
          y: this.h / 2,
          start: performance.now() / 1000,
        });
        break;
      case "send":
        this.sendAt = performance.now() / 1000;
        break;
      case "reset":
        this.sendAt = -1;
        this.exciteTarget = 0;
        break;
    }
    this.start();
  };

  private onPointer = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastRippleAt < 110) return;
    this.lastRippleAt = now;
    const rect = this.canvas.getBoundingClientRect();
    this.ripples.push({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      start: now / 1000,
    });
    if (this.ripples.length > 12) this.ripples.shift();
    this.start();
  };

  private resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    this.w = parent.clientWidth;
    this.h = parent.clientHeight;
    this.canvas.width = this.w * this.dpr;
    this.canvas.height = this.h * this.dpr;
    this.buildDots();
    if (this.isStatic) this.drawStatic();
  }

  private buildDots() {
    this.dots = [];
    if (this.w === 0 || this.h === 0) return;
    // the mark sits in a centered square, ~72% of the smaller side
    const side = Math.min(this.w, this.h) * 0.72;
    const mx = (this.w - side) / 2;
    const my = (this.h - side) / 2;
    const cols = Math.ceil(this.w / SPACING);
    const rows = Math.ceil(this.h / SPACING);
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        const x = c * SPACING + ((r % 2) * SPACING) / 2;
        const y = r * SPACING;
        const nx = (x - mx) / side;
        const ny = (y - my) / side;
        const kind = nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1 ? markKind(nx, ny) : 0;
        this.dots.push({ x, y, kind, seed: Math.random() * Math.PI * 2 });
      }
    }
  }

  private start() {
    if (this.running || this.isStatic || !this.visible) return;
    this.running = true;
    this.raf = requestAnimationFrame(this.tick);
  }

  private stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private tick = () => {
    if (!this.running) return;
    this.draw(performance.now() / 1000);
    this.raf = requestAnimationFrame(this.tick);
  };

  private drawStatic() {
    // reduced motion: one calm frame
    const { ctx, dpr } = this;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (const d of this.dots) {
      const s = (d.kind === 0 ? 2.4 : 5) * dpr;
      ctx.fillStyle =
        d.kind === 2
          ? `rgba(${LIME},0.95)`
          : d.kind === 1
            ? `rgba(${PAPER},0.9)`
            : `rgba(${PAPER},0.12)`;
      ctx.fillRect(d.x * dpr - s / 2, d.y * dpr - s / 2, s, s);
    }
  }

  private draw(t: number) {
    const { ctx, dpr } = this;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // ease excitement toward target; target itself relaxes slowly
    this.excite += (this.exciteTarget - this.excite) * 0.05;
    this.exciteTarget *= 0.995;

    // prune dead ripples
    this.ripples = this.ripples.filter((r) => t - r.start < 2.4);

    const sending = this.sendAt > 0;
    const sendElapsed = sending ? t - this.sendAt : 0;
    if (sending && sendElapsed > 2.6) {
      this.sendAt = -1;
      gridBus.emit({ type: "calm" });
    }

    const E = this.excite;

    for (const d of this.dots) {
      // breathing
      let ox = Math.sin(t * 0.6 + d.seed) * 1.1;
      let oy = Math.cos(t * 0.5 + d.seed * 1.7) * 1.1;
      let glow = 0;

      // excitement jitter
      if (E > 0.01) {
        ox += Math.sin(t * 9 + d.seed * 13) * 3.2 * E;
        oy += Math.cos(t * 11 + d.seed * 7) * 3.2 * E;
        glow += E * 0.25;
      }

      // ripples: rings travelling outward, displacing radially
      for (const r of this.ripples) {
        const age = t - r.start;
        const dist = Math.hypot(d.x - r.x, d.y - r.y);
        const radius = age * 320;
        const band = 90;
        const delta = dist - radius;
        if (delta > -band && delta < band) {
          const fall = Math.exp(-age * 1.8) * (1 - Math.abs(delta) / band);
          const push = Math.sin((delta / band) * Math.PI) * 10 * fall;
          const ang = Math.atan2(d.y - r.y, d.x - r.x);
          ox += Math.cos(ang) * push;
          oy += Math.sin(ang) * push;
          glow += fall * 0.5;
        }
      }

      // send: stream toward top-right with per-dot delay, then reform
      let alpha = 1;
      if (sending) {
        const delay = (1 - d.y / Math.max(1, this.h)) * 0.25 + d.seed * 0.04;
        const p = Math.max(0, sendElapsed - delay);
        if (sendElapsed < 1.5) {
          const fly = p * p * 900;
          ox += fly;
          oy -= fly * 0.7;
          alpha = Math.max(0, 1 - p * 1.6);
        } else {
          // reform
          const back = Math.min(1, (sendElapsed - 1.5) / 0.9);
          const eased = 1 - Math.pow(1 - back, 3);
          const fly = 1.5 * 1.5 * 900 * (1 - eased);
          ox += fly;
          oy -= fly * 0.7;
          alpha = eased;
        }
      }

      const isMark = d.kind !== 0;
      const size = ((isMark ? 5 : 2.4) + glow * (isMark ? 2 : 1.6)) * dpr;
      const a =
        d.kind === 2
          ? 0.95 * alpha
          : d.kind === 1
            ? (0.88 + glow * 0.12) * alpha
            : Math.min(0.5, 0.1 + glow * 0.3 + E * 0.06) * alpha;

      // when excited, a few field dots spark lime
      const sparkLime =
        d.kind === 0 && E > 0.25 && Math.sin(t * 3 + d.seed * 29) > 0.996 - E * 0.01;

      ctx.fillStyle =
        d.kind === 2 || sparkLime
          ? `rgba(${LIME},${Math.max(a, sparkLime ? 0.9 : 0)})`
          : d.kind === 1
            ? `rgba(${PAPER},${a})`
            : `rgba(${PAPER},${a})`;
      ctx.fillRect(
        (d.x + ox) * dpr - size / 2,
        (d.y + oy) * dpr - size / 2,
        size,
        size,
      );
    }

    // nothing left animating? keep running anyway while visible (breathing is cheap)
  }
}

// keep bundlers from complaining about unused INK (field dots on paper variant may use it later)
void INK;
