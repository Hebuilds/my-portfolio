/** What the device is like. Read once; everything that moves checks here first. */

const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');

export const env = {
  /** fingers, not a mouse: native scrolling, stills instead of autoplaying video */
  touch: window.matchMedia('(pointer: coarse)').matches,
  reduced: mqReduce.matches,
  /** the visitor asked the browser to save data */
  saveData: !!(navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData,
  get small(): boolean {
    return window.innerWidth <= 760;
  },
};
mqReduce.addEventListener('change', (e) => (env.reduced = e.matches));

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** page-space top of an element, ignoring transforms */
export function pageTop(el: HTMLElement): number {
  let y = 0;
  let n: HTMLElement | null = el;
  while (n) {
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return y;
}
export function pageLeft(el: HTMLElement): number {
  let x = 0;
  let n: HTMLElement | null = el;
  while (n) {
    x += n.offsetLeft;
    n = n.offsetParent as HTMLElement | null;
  }
  return x;
}
