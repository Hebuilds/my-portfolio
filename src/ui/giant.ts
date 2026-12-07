import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { env } from '../core/env';

/**
 * The giant words. The section is tall; inside it one screen stays put (CSS sticky) while
 * a very wide row of words slides sideways as you scroll down. Sticky + one transform is
 * the steadiest way to do this on a phone: the browser does the pinning, we only move a row.
 */
export function initGiant() {
  const sec = document.querySelector<HTMLElement>('.giant');
  const track = sec?.querySelector<HTMLElement>('.giant__track');
  if (!sec || !track) return;

  if (env.reduced) {
    // no travel: the row simply scrolls sideways under the finger
    sec.classList.add('giant--static');
    return;
  }

  let dist = 0;
  const measure = () => {
    dist = Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
    // one screen for the pinned view, plus the scrolling it takes to bring the row across
    // (a little less than the row is long, so the ride never drags; shorter still on a phone)
    sec.style.setProperty('--dist', `${Math.round(dist * (env.small ? 0.62 : 0.8))}px`);
  };
  const setX = gsap.quickSetter(track, 'x', 'px');
  // pieces pinned to the words drift a little against them, for depth
  const loose = [...track.querySelectorAll<HTMLElement>('[data-par]')].map((el) => ({
    set: gsap.quickSetter(el, 'x', 'px'),
    k: parseFloat(el.dataset.par || '0'),
  }));

  measure();
  ScrollTrigger.addEventListener('refreshInit', measure);
  ScrollTrigger.create({
    trigger: sec,
    start: 'top top',
    end: 'bottom bottom',
    scrub: env.touch ? true : 0.45,
    onUpdate: (self) => {
      setX(-dist * self.progress);
      const c = (self.progress - 0.5) * 2;
      for (const l of loose) l.set(c * l.k);
    },
  });
}
