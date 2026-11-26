import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { env } from './env';

gsap.registerPlugin(ScrollTrigger);
// the address bar hiding is not a layout change worth re-measuring every trigger for
ScrollTrigger.config({ ignoreMobileResize: true });

export let lenis: Lenis;

export function initScroll() {
  lenis = new Lenis({
    autoRaf: false,
    lerp: env.reduced ? 1 : 0.095,
    wheelMultiplier: 1,
    smoothWheel: !env.reduced,
    // On phones, native touch scrolling runs on a separate thread and gets ahead of the
    // canvas, so pictures slide against the text. Driving touch scroll from the same loop
    // as the renderer keeps the two locked together.
    syncTouch: env.touch && !env.reduced,
    syncTouchLerp: 0.1,
    touchMultiplier: 1.15,
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.lagSmoothing(0);

  document.querySelectorAll<HTMLElement>('[data-scroll-to]').forEach((el) => {
    el.addEventListener('click', (e) => {
      const target = el.dataset.scrollTo!;
      const node = document.querySelector<HTMLElement>(target);
      if (!node) return;
      e.preventDefault();
      document.documentElement.classList.remove('menu-open');
      window.dispatchEvent(new CustomEvent('menu:close'));
      window.dispatchEvent(new CustomEvent('nav:to', { detail: { target, el } }));
      lenis.scrollTo(node, { offset: target === '#top' ? 0 : -84, duration: env.reduced ? 0 : 1.5, easing: (t) => 1 - Math.pow(1 - t, 4) });
    });
  });
  return lenis;
}

/** current scroll in px, in step with the frame being rendered */
export const scrollY = () => (lenis ? lenis.scroll : window.scrollY);
