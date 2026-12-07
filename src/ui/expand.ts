import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { env, lerp } from '../core/env';
import { pageLeft, pageTop } from '../core/dom';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * "Small card grows into the big frame", driven by scroll — and it fits itself.
 *
 * The frame lives at its final position in the layout; it is transformed back onto
 * the slot's rect and grows from there. While you scroll the first part of the range
 * it follows your scroll (eased, never jerky). Once it is past `commit` of the way,
 * it decides for you and glides the rest of the way to full size on its own; scroll
 * back below `release` and it glides home to the small card. The WebGL plane simply
 * follows the frame's bounding box.
 */
export function expandFromSlot(opts: {
  frame: HTMLElement;
  slot: HTMLElement;
  /** final rect of the frame in page coordinates */
  natural: () => Box;
  start: string;
  endTrigger: HTMLElement;
  end: string;
  onProgress?: (p: number, eased: number) => void;
  /** past this much of the scroll range it fills the space by itself (default 0.42) */
  commit?: number;
  /** below this it goes back to following the scroll (default 0.18) */
  release?: number;
}) {
  const { frame, slot } = opts;
  const commit = opts.commit ?? 0.42;
  const release = opts.release ?? 0.18;
  let S: Box = { x: 0, y: 0, w: 1, h: 1 };
  let F: Box = { x: 0, y: 0, w: 1, h: 1 };
  let scrolled = 0; // where the scroll says we are, 0..1
  let shown = -1; // what is on screen
  let fitted = false; // it decided to fill the space

  const measure = () => {
    S = { x: pageLeft(slot), y: pageTop(slot), w: slot.offsetWidth, h: slot.offsetHeight };
    F = opts.natural();
  };
  const apply = (p: number) => {
    const e = p * p * (3 - 2 * p);
    if (p >= 0.9995) frame.style.transform = '';
    else {
      const x = lerp(S.x, F.x, e) - F.x;
      const y = lerp(S.y, F.y, e) - F.y;
      const sx = lerp(S.w, F.w, e) / F.w;
      const sy = lerp(S.h, F.h, e) / F.h;
      frame.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${sx}, ${sy})`;
    }
    opts.onProgress?.(p, e);
  };

  const goal = () => {
    if (scrolled >= commit) fitted = true;
    else if (scrolled <= release) fitted = false;
    // once it has decided, it fills the space; otherwise it tracks the scroll
    return fitted ? 1 : scrolled;
  };

  const tick = (_t: number, deltaMs: number) => {
    const target = goal();
    if (Math.abs(target - shown) < 0.0005) {
      if (shown !== target) apply((shown = target));
      return;
    }
    const dt = Math.min(0.05, deltaMs / 1000);
    // a soft spring: slower when it is gliding on its own, so the fill reads as one calm motion
    const k = fitted ? 4.2 : 9;
    shown = env.reduced ? target : shown + (target - shown) * (1 - Math.exp(-k * dt));
    apply(shown);
  };
  gsap.ticker.add(tick);

  return ScrollTrigger.create({
    trigger: slot,
    start: opts.start,
    endTrigger: opts.endTrigger,
    end: opts.end,
    onUpdate: (self) => (scrolled = self.progress),
    onRefresh: (self) => {
      measure();
      scrolled = self.progress;
      if (shown < 0) shown = goal();
      apply(shown);
    },
  });
}
