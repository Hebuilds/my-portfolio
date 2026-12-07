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
  const tick = (_t: number, deltaMs: number) => {
    const dt = Math.min(0.05, deltaMs / 1000);
    // it keeps running on its own, and scrolling pushes it along faster
    const s = window.scrollY;
    x -= 70 * dt + (s - lastScroll) * 0.35;
    lastScroll = s;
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
