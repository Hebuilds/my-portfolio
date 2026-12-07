import gsap from 'gsap';
import { env } from '../core/env';

/**
 * The loader: the N-mark builds itself (the bar draws, the two triangles slot in) on an
 * ink screen while the page gets ready behind it — fonts, the paper textures, the first
 * pictures. The counter follows that real progress, so when the loader leaves there is
 * nothing left to stutter. Then the mark flies into the logo on the page and the ink
 * wipes away at 45°.
 */
export class Loader {
  private el = document.querySelector<HTMLElement>('.loader');
  private count = document.querySelector<HTMLElement>('[data-loader-count]');
  private target = 0;
  private shown = 0;
  private t0 = performance.now();
  private done = false;
  private resolveReady!: () => void;
  /** resolves once the counter has reached 100 (or the time cap has passed) */
  readonly ready = new Promise<void>((r) => (this.resolveReady = r));
  /** shortest time the loader stays up: the mark needs about this long to assemble */
  private minMs: number;

  constructor() {
    const seen = (() => {
      try {
        return !!sessionStorage.getItem('ng-seen');
      } catch {
        return false;
      }
    })();
    this.minMs = env.reduced || seen ? 600 : 1500;
    if (!this.el) {
      this.done = true;
      this.resolveReady();
      return;
    }
    if (seen) this.el.classList.add('is-quick');
    // never hang: whatever is still loading after this carries on in the background
    window.setTimeout(() => this.set(1), 6000);
    gsap.ticker.add(this.tick);
  }

  /** report progress, 0..1; it only ever moves forward */
  set(p: number) {
    this.target = Math.max(this.target, Math.min(1, p));
  }

  private tick = () => {
    if (!this.el || this.done) return;
    const elapsed = performance.now() - this.t0;
    // the counter eases toward the real progress, and never runs ahead of the minimum time
    const cap = Math.min(1, elapsed / this.minMs);
    const goal = Math.min(this.target, cap);
    this.shown += (goal - this.shown) * 0.12;
    if (goal - this.shown < 0.004) this.shown = goal;
    if (this.count) this.count.textContent = String(Math.round(this.shown * 100)).padStart(3, '0');
    this.el.style.setProperty('--p', this.shown.toFixed(3));
    if (this.shown >= 1 && elapsed >= this.minMs) {
      this.done = true;
      gsap.ticker.remove(this.tick);
      this.resolveReady();
    }
  };

  /** The mark flies to the logo on the page, the ink wipes away; `onReveal` runs as the page appears. */
  out(onReveal: () => void) {
    try {
      sessionStorage.setItem('ng-seen', '1');
    } catch {
      /* private mode */
    }
    const el = this.el;
    const html = document.documentElement;
    if (!el) {
      html.classList.remove('is-loading');
      onReveal();
      return;
    }
    if (env.reduced) {
      html.classList.remove('is-loading');
      onReveal();
      gsap.to(el, { opacity: 0, duration: 0.4, onComplete: () => el.remove() });
      return;
    }
    const mark = el.querySelector<HTMLElement>('.loader__mark')!;
    const paper = el.querySelector<HTMLElement>('.loader__paper')!;
    const logo = document.querySelector<HTMLElement>('[data-logo-target]');
    const from = mark.getBoundingClientRect();
    // the N in the logo artwork is a square at its left edge, as tall as the image
    const box = logo?.getBoundingClientRect();
    // if the page was reloaded part-way down, the logo is off screen: the mark just fades
    const to = box && box.bottom > 0 && box.top < window.innerHeight ? box : undefined;
    const tl = gsap.timeline({
      onComplete: () => {
        el.remove();
        html.classList.remove('logo-hidden');
      },
    });
    html.classList.add('logo-hidden');
    tl.to(el.querySelectorAll('.loader__meta'), { opacity: 0, y: 8, duration: 0.3, ease: 'power2.in' }, 0);
    if (to && to.width > 0) {
      const size = to.height * 0.86;
      const s = size / from.width;
      tl.to(
        mark,
        {
          x: to.left + to.height * 0.07 + size / 2 - (from.left + from.width / 2),
          y: to.top + to.height / 2 - (from.top + from.height / 2),
          scale: s,
          duration: 0.95,
          ease: 'expo.inOut',
        },
        0.1,
      );
    }
    // the paper leaves along the N's diagonal, uncovering the page from the top-left
    tl.fromTo(
      paper,
      { '--wipe': '0%' },
      { '--wipe': '100%', duration: 0.9, ease: 'power3.inOut', onStart: () => html.classList.remove('is-loading') },
      0.45,
    );
    tl.add(onReveal, 0.6);
    tl.to(mark, { opacity: 0, duration: 0.2 }, 1.0);
  }
}
