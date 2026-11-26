import gsap from 'gsap';
import { env } from '../core/env';
import { buildRoll } from './text';

/** Menu card: opens from the MENU pill, closes on outside click / Esc / navigation. */
export function initMenu() {
  const html = document.documentElement;
  const toggle = document.querySelector<HTMLButtonElement>('.menu-toggle')!;
  const label = toggle.querySelector<HTMLElement>('.menu-toggle__open')!;
  const menu = document.querySelector<HTMLElement>('.menu')!;
  const cards = menu.querySelectorAll<HTMLElement>('.menu__card');
  let open = false;

  const set = (next: boolean) => {
    if (next === open) return;
    open = next;
    html.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-hidden', String(!open));
    buildRoll(label, open ? 'Close' : 'Menu');
    gsap.killTweensOf(cards);
    if (open) {
      gsap.set(menu, { visibility: 'visible' });
      gsap.fromTo(
        cards,
        { opacity: 0, y: -14, scale: 0.94, transformOrigin: '100% 0%' },
        { opacity: 1, y: 0, scale: 1, duration: env.reduced ? 0 : 0.7, ease: 'expo.out', stagger: 0.07 },
      );
    } else {
      gsap.to(cards, {
        opacity: 0,
        y: -8,
        scale: 0.97,
        duration: env.reduced ? 0 : 0.3,
        ease: 'power2.in',
        onComplete: () => gsap.set(menu, { visibility: 'hidden' }),
      });
    }
  };

  toggle.addEventListener('click', () => set(!open));
  window.addEventListener('menu:close', () => set(false));
  window.addEventListener('keydown', (e) => e.key === 'Escape' && set(false));
  document.addEventListener('pointerdown', (e) => {
    if (!open) return;
    const t = e.target as Node;
    if (!menu.contains(t) && !toggle.contains(t)) set(false);
  });
}

/** Pills lean toward the cursor and spring back. */
export function initMagnetic() {
  if (env.touch || env.reduced) return;
  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.9, ease: 'elastic.out(1, 0.45)' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.9, ease: 'elastic.out(1, 0.45)' });
    el.addEventListener('pointermove', (e) => {
      const b = el.getBoundingClientRect();
      xTo((e.clientX - (b.left + b.width / 2)) * 0.32);
      yTo((e.clientY - (b.top + b.height / 2)) * 0.42);
    });
    el.addEventListener('pointerleave', () => {
      xTo(0);
      yTo(0);
    });
  });
}
