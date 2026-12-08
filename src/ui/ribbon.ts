import gsap from 'gsap';
import { env } from '../core/env';

/**
 * The ribbon: a strip of paper tape waving across the page with words running along it.
 * The words ride the curve (SVG text on a path); it only animates while it is on screen.
 */
export function initRibbon() {
  const ribbon = document.querySelector<HTMLElement>('.ribbon');
  const tp = ribbon?.querySelector<SVGTextPathElement>('textPath');
  if (!ribbon || !tp) return;
  const phrase = tp.textContent ?? '';
  tp.textContent = phrase.repeat(8);
  if (env.reduced) return;

  // how long one phrase is along the path, so the loop is seamless
  let unit = 0;
  const measure = () => {
    const text = tp.parentNode as SVGTextElement;
    unit = text.getComputedTextLength() / 8;
  };
  measure();
  document.fonts.ready.then(measure);

  let x = 0;
  let lastScroll = window.scrollY;
  // Moving text along a curve is redrawn by the main thread. On a phone that would compete
  // with the finger's scrolling, so there it rests while the page is moving and runs at
  // 30 frames a second otherwise.
  let movedAt = -1e9;
  if (env.touch) window.addEventListener('scroll', () => (movedAt = performance.now()), { passive: true });
  let acc = 0;
  const tick = (_t: number, deltaMs: number) => {
    const dt = Math.min(0.05, deltaMs / 1000);
    const s = window.scrollY;
    if (env.touch) {
      lastScroll = s;
      if (performance.now() - movedAt < 160) return;
      acc += dt;
      if (acc < 1 / 30) return;
      x -= 70 * acc;
      acc = 0;
    } else {
      // it keeps running on its own, and scrolling pushes it along faster
      x -= 70 * dt + (s - lastScroll) * 0.35;
      lastScroll = s;
    }
    if (unit > 0) x = ((x % unit) - unit) % unit;
    tp.setAttribute('startOffset', x.toFixed(1));
  };
  let on = false;
  new IntersectionObserver((entries) => {
    const now = entries.some((e) => e.isIntersecting);
    if (now === on) return;
    on = now;
    lastScroll = window.scrollY;
    if (on) gsap.ticker.add(tick);
    else gsap.ticker.remove(tick);
  }).observe(ribbon);
}
