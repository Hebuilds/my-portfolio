import './styles/tokens.css';
import './styles/base.css';
import './styles/sections.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { env, smooth } from './core/env';
import { tickPointer } from './core/pointer';
import { initScroll, lenis } from './core/scroll';
import { initTheme } from './core/theme';
import { initMenu } from './ui/chrome';
import { expandFromSlot } from './ui/expand';
import { initRequest } from './ui/request';
import { Loader } from './ui/loader';
import { initReveal, playReveal } from './ui/text';
import { buildWork, drawPlaceholders, initPeek, initVideos } from './ui/work';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;

/** page-space offsets (transforms ignored), as the layout defines them */
function pageBox(el: HTMLElement) {
  let x = 0;
  let y = 0;
  let n: HTMLElement | null = el;
  while (n) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

/**
 * The page itself: content, scroll, text, the form. None of this waits for 3D.
 * WebGL is a second download that starts once the page is readable.
 */
function boot() {
  history.scrollRestoration = 'manual';
  buildWork();
  initTheme();
  initScroll();
  initMenu();
  initRequest();
  initVideos();
  initPeek();

  // ---- one loop: scroll → pointer → GL, so the canvas never lags the text ----
  let glFrame: ((time: number, dt: number) => void) | null = null;
  let last = performance.now() / 1000;
  gsap.ticker.add((time) => {
    const dt = Math.min(0.05, Math.max(0.001, time - last));
    last = time;
    lenis.raf(time * 1000);
    tickPointer();
    glFrame?.(time, dt);
  });

  // ---- the request banner grows out of the small card beside the intro ----
  const frame = $('.banner__frame');
  const label = $('.banner__label');
  const ruler = $('.banner .ruler');
  expandFromSlot({
    frame,
    slot: $('[data-slot="banner"]'),
    natural: () => pageBox(frame),
    start: 'center 64%',
    endTrigger: $('.banner__wrap'),
    end: 'top 13%',
    onProgress: (p) => {
      label.style.opacity = String(smooth(0.72, 1, p));
      label.style.pointerEvents = p > 0.9 ? 'auto' : 'none';
      // the ruler above steps aside while the banner grows over it
      ruler.style.opacity = String(1 - smooth(0.02, 0.25, p) * (1 - smooth(0.97, 1, p)));
    },
  });

  // ---- the floating request button: after the hero, until the form is on screen ----
  const fab = $('.fab');
  let pastHero = false;
  let atForm = false;
  const syncFab = () => fab.classList.toggle('is-on', pastHero && !atForm);
  ScrollTrigger.create({ trigger: '.hero__cta', start: 'bottom top', end: 'max', onToggle: (s) => ((pastHero = s.isActive), syncFab()) });
  ScrollTrigger.create({ trigger: '.request', start: 'top 70%', end: 'max', onToggle: (s) => ((atForm = s.isActive), syncFab()) });

  // ---- the loader: the page is shown once fonts, 3D and the first pictures are ready ----
  const loader = new Loader();
  lenis.stop();
  loader.set(0.06);
  let glStart: (() => void) | null = null;
  let revealed = false;
  loader.ready.then(() =>
    loader.out(() => {
      revealed = true;
      lenis.start();
      playReveal('.hero [data-reveal]');
      ScrollTrigger.refresh();
      // the wordmark assembles as the loader leaves
      glStart?.();
    }),
  );

  const fonts = Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
  fonts.then(() => {
    drawPlaceholders();
    initReveal();
    document.documentElement.classList.add('is-ready');
    ScrollTrigger.refresh();
    loader.set(0.3);
    loadGL();
  });

  /** the pictures in the first screen, decoded, so they don't pop in after the loader */
  const firstPictures = () =>
    Promise.all(
      [...document.querySelectorAll<HTMLImageElement>('.recent img, .hero img')]
        .filter((i) => i.getBoundingClientRect().top < window.innerHeight * 1.5)
        .map((i) => (i.loading = 'eager', i.decode().catch(() => undefined))),
    );

  // ---- 3D: skipped when the visitor is saving data ----
  const loadGL = () => {
    // `?static` in the address shows the page exactly as it is without 3D (for checking the fallback)
    if (env.saveData || new URLSearchParams(location.search).has('static')) {
      document.documentElement.classList.add('no-gl');
      void firstPictures().then(() => loader.set(1));
      return;
    }
    const go = async () => {
      try {
        const { boot: bootGL } = await import('./gl/boot');
        loader.set(0.45);
        const gl = await bootGL((p) => loader.set(0.45 + p * 0.45));
        glFrame = gl.frame;
        glStart = gl.start;
        // the loader ran out of patience before the 3D was ready: start it now
        if (revealed) gl.start();
      } catch (err) {
        console.warn('3D unavailable, showing the static layout.', err);
        document.documentElement.classList.add('no-gl');
      }
      await firstPictures();
      loader.set(1);
    };
    void go();
  };
}

boot();
