import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { env } from '../core/env';

/**
 * The desk: taped papers that drift past each other as the page scrolls, and one card
 * whose sentence inks itself in, letter by letter, while you read it.
 */
export function initDesk() {
  const desk = document.querySelector<HTMLElement>('.desk');
  if (!desk) return;

  // the sentence on the paper card
  const say = desk.querySelector<HTMLElement>('[data-ink]');
  if (say) {
    const text = (say.textContent ?? '').trim();
    say.innerHTML =
      `<span class="sr">${text}</span>` +
      text
        .split(' ')
        .map((w) => `<span class="w" aria-hidden="true">${[...w].map((c) => `<i>${c}</i>`).join('')}</span>`)
        .join(' ');
    const chars = [...say.querySelectorAll<HTMLElement>('i')];
    if (!env.reduced) {
      gsap.set(chars, { opacity: 0.14 });
      gsap.to(chars, {
        opacity: 1,
        ease: 'none',
        stagger: 0.5,
        scrollTrigger: { trigger: say, start: 'top 82%', end: 'bottom 45%', scrub: env.touch ? true : 0.4 },
      });
    }
  }

  if (env.reduced) return;
  // each paper drifts at its own pace (small distances: enough to feel loose, never jumpy).
  // Not on phones: a paper moved by script trails the finger's native scroll and judders.
  if (!env.touch) desk.querySelectorAll<HTMLElement>('[data-drift]').forEach((el) => {
    const amount = parseFloat(el.dataset.drift || '0') * (env.small ? 0.45 : 1);
    if (!amount) return;
    gsap.fromTo(
      el,
      { y: amount },
      { y: -amount, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: env.touch ? true : 0.6 } },
    );
  });
  // papers settle into view with a little turn
  desk.querySelectorAll<HTMLElement>('[data-settle]').forEach((el) => {
    const inner = el.firstElementChild as HTMLElement | null;
    if (!inner) return;
    gsap.from(inner, {
      opacity: 0,
      scale: 0.86,
      rotation: (parseFloat(el.dataset.settle || '0') || 0) * 3,
      duration: 0.9,
      ease: 'back.out(1.4)',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });
  ScrollTrigger.refresh();
}
