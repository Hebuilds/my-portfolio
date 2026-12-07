import './styles/tokens.css';
import './styles/base.css';
import './styles/work.css';
import './styles/page.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { env } from './core/env';
import { trackLoading } from './core/ready';
import { initScroll } from './core/scroll';
import { dropIn, initLetters } from './ui/letters';
import { Loader } from './ui/loader';
import { initRequest } from './ui/request';
import { mountShell } from './ui/shell';
import { initVideos } from './ui/videos';

/*
 * The pages written by tools/pages.mjs: one per project, privacy, and the 404 page.
 * Their words are already in the HTML (so search engines read them without running
 * anything); this only adds the shared tab, sheet and footer, and the motion.
 */

const loader = new Loader();
trackLoading(loader, ['/tex/lime.webp', '/tex/ink.webp', '/brand/02_noirgrid_dark_horizontal.png']);

mountShell();
initRequest();
initScroll();
initLetters();
initVideos();

// the recording and the two stills lean into place as they arrive
if (!env.reduced)
  document.querySelectorAll<HTMLElement>('.pbody__media, .pbody__stills img, .pnext').forEach((el, i) => {
    gsap.from(el, {
      opacity: 0,
      y: 50,
      rotation: i % 2 ? 2.5 : -2.5,
      duration: 0.9,
      ease: 'back.out(1.3)',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    });
  });

const words = [...document.querySelectorAll<HTMLElement>('.whero [data-letters][data-manual]')];
const rest = document.querySelectorAll<HTMLElement>('.whero__home, .whero .eyebrow, .whero__sub, .phero__tags, .lost__btns');
if (!env.reduced) gsap.set(rest, { opacity: 0, y: 22 });

loader.ready.then(() => {
  ScrollTrigger.refresh();
  loader.out(() => {
    words.forEach((w, i) => dropIn([...w.querySelectorAll<HTMLElement>('.ltr')], { delay: 0.05 + i * 0.2, stagger: 0.045 }));
    if (!env.reduced) gsap.to(rest, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.1, delay: 0.45 });
  });
});
window.addEventListener('load', () => ScrollTrigger.refresh());
