import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { env } from './env';

gsap.registerPlugin(ScrollTrigger);
// a phone's address bar hiding is not a layout change worth re-measuring everything for
ScrollTrigger.config({ ignoreMobileResize: true });

let lenis: Lenis | null = null;

/**
 * Scrolling. Phones keep their own native scrolling — it runs off the main thread and
 * nothing we could write is smoother. With a mouse wheel the page gets an eased scroll.
 */
export function initScroll() {
  if (!env.touch && !env.reduced) {
    lenis = new Lenis({ autoRaf: false, lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis!.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // any [data-scroll-to="#id"] glides to that section when it is on this page;
  // if it is not (the link is to another page), the browser follows the link as usual
  document.addEventListener('click', (e) => {
    const el = (e.target as Element | null)?.closest<HTMLElement>('[data-scroll-to]');
    if (!el) return;
    const node = document.querySelector<HTMLElement>(el.dataset.scrollTo!);
    if (!node) return;
    e.preventDefault();
    window.dispatchEvent(new CustomEvent('sheet:close'));
    scrollToEl(node);
  });
}

export function scrollToEl(node: HTMLElement, offset = 0) {
  if (lenis) lenis.scrollTo(node, { offset, duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else node.scrollIntoView({ behavior: env.reduced ? 'auto' : 'smooth', block: 'start' });
}

/** Freeze the page behind the loader or the booking sheet. */
export function lockScroll(lock: boolean) {
  if (lenis) lock ? lenis.stop() : lenis.start();
  document.documentElement.style.overflow = lock ? 'hidden' : '';
}
