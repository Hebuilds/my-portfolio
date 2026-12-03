import './styles/tokens.css';
import './styles/base.css';
import './styles/sections.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { env, smooth } from './core/env';
import { tickPointer } from './core/pointer';
import { initScroll, lenis } from './core/scroll';
import { initTheme } from './core/theme';
import { initMenu, initStatus } from './ui/chrome';
import { expandFromSlot } from './ui/expand';
import { initRequest } from './ui/request';
import { initCrosshair } from './ui/grid';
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
  initStatus();
  initCrosshair();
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
  expandFromSlot({
    frame,
    slot: $('[data-slot="banner"]'),
    natural: () => pageBox(frame),
    start: 'center 64%',
    endTrigger: $('.banner__wrap'),
    end: 'top 13%',
    // it grows a grid column at a time
    snap: 8,
    onProgress: (p) => {
      label.style.opacity = String(smooth(0.78, 1, p));
      label.style.pointerEvents = p > 0.9 ? 'auto' : 'none';
    },
  });

  // ---- the floating request button: after the hero, until the form is on screen ----
  const fab = $('.fab');
  let pastHero = false;
  let atForm = false;
  const syncFab = () => fab.classList.toggle('is-on', pastHero && !atForm);
  ScrollTrigger.create({ trigger: '.hero__cta', start: 'bottom top', end: 'max', onToggle: (s) => ((pastHero = s.isActive), syncFab()) });
  ScrollTrigger.create({ trigger: '.request', start: 'top 70%', end: 'max', onToggle: (s) => ((atForm = s.isActive), syncFab()) });

  // ---- text arrives as soon as the font has ----
  const fonts = Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]);
  fonts.then(() => {
    drawPlaceholders();
    initReveal();
    playReveal('.hero [data-reveal]');
    document.documentElement.classList.add('is-ready');
    ScrollTrigger.refresh();
    loadGL();
  });

  // ---- 3D: fetched after the page is up, skipped when the visitor is saving data ----
  const loadGL = () => {
    // `?static` in the address shows the page exactly as it is without 3D (for checking the fallback)
    if (env.saveData || new URLSearchParams(location.search).has('static')) return void document.documentElement.classList.add('no-gl');
    const go = async () => {
      try {
        const { boot: bootGL } = await import('./gl/boot');
        glFrame = await bootGL();
      } catch (err) {
        console.warn('3D unavailable, showing the static layout.', err);
        document.documentElement.classList.add('no-gl');
      }
    };
    if ('requestIdleCallback' in window) requestIdleCallback(() => void go(), { timeout: 600 });
    else setTimeout(go, 120);
  };
}

boot();
