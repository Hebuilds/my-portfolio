import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { lerp } from '../core/env';
import { pageLeft, pageTop } from '../core/dom';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Scroll-linked "small card grows into the big frame".
 * The frame lives at its final position in the layout; while the trigger range
 * plays it is transformed back onto the slot's rect. The WebGL plane simply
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
}) {
  const { frame, slot } = opts;
  let S: Box = { x: 0, y: 0, w: 1, h: 1 };
  let F: Box = { x: 0, y: 0, w: 1, h: 1 };

  const measure = () => {
    S = { x: pageLeft(slot), y: pageTop(slot), w: slot.offsetWidth, h: slot.offsetHeight };
    F = opts.natural();
  };
  const apply = (p: number) => {
    const e = p * p * (3 - 2 * p);
    if (p >= 1) frame.style.transform = '';
    else {
      const x = lerp(S.x, F.x, e) - F.x;
      const y = lerp(S.y, F.y, e) - F.y;
      const sx = lerp(S.w, F.w, e) / F.w;
      const sy = lerp(S.h, F.h, e) / F.h;
      frame.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${sx}, ${sy})`;
    }
    opts.onProgress?.(p, e);
  };

  return ScrollTrigger.create({
    trigger: slot,
    start: opts.start,
    endTrigger: opts.endTrigger,
    end: opts.end,
    onUpdate: (self) => apply(self.progress),
    onRefresh: (self) => {
      measure();
      apply(self.progress);
    },
  });
}
