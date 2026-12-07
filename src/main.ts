import './styles/tokens.css';
import './styles/base.css';
import './styles/home.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { env, esc } from './core/env';
import { trackLoading } from './core/ready';
import { initScroll } from './core/scroll';
import { services } from './site';
import { initBadge } from './ui/badge';
import { initDesk } from './ui/desk';
import { initFeatured } from './ui/featured';
import { initGiant } from './ui/giant';
import { dropIn, initLetters } from './ui/letters';
import { Loader } from './ui/loader';
import { initRequest } from './ui/request';
import { initRibbon } from './ui/ribbon';
import { mountShell } from './ui/shell';
import { sticker } from './ui/stickers';
import { initVideos } from './ui/videos';

/* The home page. Everything here is plain HTML and CSS moved with transforms:
   no canvas, no WebGL, so a phone has very little to do. */

const loader = new Loader();
trackLoading(loader, ['/tex/lime.webp', '/tex/ink.webp', '/brand/02_noirgrid_dark_horizontal.png']);

// the tab, the WhatsApp button, the booking sheet, the call to action and the footer
mountShell();
initRequest();
initScroll();

// the round service labels pinned to the giant words: tap one to book that kind of site
document.querySelectorAll<HTMLElement>('[data-sticker]').forEach((el) => {
  const s = services.find((x) => x.id === el.dataset.sticker);
  if (!s) return el.remove();
  el.outerHTML = sticker(
    esc(s.short),
    'TAP TO BOOK • TAP TO BOOK • TAP TO BOOK •',
    el.className,
    `data-book data-pick="${esc(s.id)}" role="button" tabindex="0" aria-label="Book: ${esc(s.title)}"`,
  );
});

initFeatured();
initLetters();
initDesk();
initRibbon();
initGiant();
initVideos();
const badge = initBadge();

// ---- the entrance, once the loader lets go ----
const words = [...document.querySelectorAll<HTMLElement>('.hero__w')];
const rest = document.querySelectorAll<HTMLElement>('.hero__tag, .hero__line, .label');
if (!env.reduced) gsap.set(rest, { opacity: 0, y: 26 });

loader.ready.then(() => {
  // fonts are in: measure everything once more before anything moves
  ScrollTrigger.refresh();
  loader.out(() => {
    words.forEach((w, i) => dropIn([...w.querySelectorAll<HTMLElement>('.ltr')], { delay: 0.05 + i * 0.24, stagger: 0.05 }));
    if (!env.reduced) gsap.to(rest, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.12, delay: 0.55 });
    badge?.enter();
  });
});

// pictures and late fonts can still nudge the layout
window.addEventListener('load', () => ScrollTrigger.refresh());
