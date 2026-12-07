import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { env, esc } from '../core/env';

/** a steady pseudo-random number from a seed, so the same word always sits the same way */
const jitter = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Set a word letter by letter. Each letter gets its own small tilt and lift, so giant
 * words look hand-placed rather than typeset; `dropIn` then lets them fall into place.
 */
export function splitLetters(el: HTMLElement, wobble = 1): HTMLElement[] {
  const text = (el.textContent ?? '').trim().replace(/\s+/g, ' ');
  const seed = text.length * 7 + text.charCodeAt(0);
  let i = 0;
  // a word stays in one piece (it may only wrap between words); screen readers get the plain text
  const words = text.split(' ').map((word) => {
    const letters = [...word].map((ch) => {
      const r = ((jitter(seed + i) - 0.5) * 7 * wobble).toFixed(2);
      const y = ((jitter(seed + i * 3.3) - 0.5) * 0.05 * wobble).toFixed(3);
      i++;
      return `<span class="ltr" data-r="${r}" style="position:relative;top:${y}em;transform:rotate(${r}deg)">${esc(ch)}</span>`;
    });
    return `<span class="wd" aria-hidden="true">${letters.join('')}</span>`;
  });
  el.innerHTML = `<span class="sr">${esc(text)}</span>${words.join(' ')}`;
  return [...el.querySelectorAll<HTMLElement>('.ltr')];
}

/** Letters fall in from above, one after another, each landing on its own tilt. */
export function dropIn(letters: HTMLElement[], opts: { delay?: number; stagger?: number } = {}) {
  if (env.reduced || !letters.length) return;
  gsap.fromTo(
    letters,
    { yPercent: -140, rotation: (i) => (jitter(i + 3) - 0.5) * 60, opacity: 0 },
    {
      yPercent: 0,
      rotation: (_i, t) => parseFloat((t as HTMLElement).dataset.r ?? '0'),
      opacity: 1,
      duration: 0.85,
      ease: 'back.out(1.5)',
      stagger: opts.stagger ?? 0.045,
      delay: opts.delay ?? 0,
      overwrite: true,
    },
  );
}

/** Hide letters until their drop (so nothing flashes before the animation). */
export function hold(letters: HTMLElement[]) {
  if (!env.reduced) gsap.set(letters, { opacity: 0 });
}

/** Every [data-letters] heading: split it, and drop it in the first time it scrolls into view. */
export function initLetters(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>('[data-letters]').forEach((el) => {
    if (el.dataset.lettersDone) return;
    el.dataset.lettersDone = '1';
    const letters = splitLetters(el, parseFloat(el.dataset.letters || '1') || 1);
    if (el.hasAttribute('data-manual')) return void hold(letters);
    hold(letters);
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => dropIn(letters) });
  });
}
