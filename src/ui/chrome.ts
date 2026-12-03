import { site } from '../site';

/**
 * The menu: a panel that cuts in from the right. The N-mark button folds into an ×.
 * Closes on Esc, on the scrim, and on any link inside it; focus stays inside while open.
 */
export function initMenu() {
  const html = document.documentElement;
  const toggle = document.querySelector<HTMLButtonElement>('.menu-toggle')!;
  const menu = document.querySelector<HTMLElement>('.menu')!;
  let open = false;

  const focusables = () => [...menu.querySelectorAll<HTMLElement>('a[href], button:not([hidden])')];
  const set = (next: boolean) => {
    if (next === open) return;
    open = next;
    html.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.setAttribute('aria-hidden', String(!open));
    if (open) window.setTimeout(() => focusables()[0]?.focus({ preventScroll: true }), 60);
    else if (menu.contains(document.activeElement)) toggle.focus({ preventScroll: true });
  };

  toggle.addEventListener('click', () => set(!open));
  document.querySelectorAll('[data-menu-close]').forEach((el) => el.addEventListener('click', () => set(false)));
  window.addEventListener('menu:close', () => set(false));
  window.addEventListener('keydown', (e) => {
    if (!open) return;
    if (e.key === 'Escape') return set(false);
    if (e.key !== 'Tab') return;
    // keep Tab inside the panel (and its toggle)
    const list = [toggle, ...focusables()];
    const i = list.indexOf(document.activeElement as HTMLElement);
    const next = e.shiftKey ? (i <= 0 ? list.length - 1 : i - 1) : i === list.length - 1 ? 0 : i + 1;
    e.preventDefault();
    list[next].focus();
  });
}

/** The header's live line: local time in Kigali and the studio's status. */
export function initStatus() {
  const clock = document.querySelector<HTMLElement>('[data-clock]');
  const status = document.querySelector<HTMLElement>('[data-studio-status]');
  if (status) status.textContent = site.status;
  if (!clock) return;
  const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Kigali' });
  const tick = () => (clock.textContent = fmt.format(new Date()));
  tick();
  window.setInterval(tick, 15000);
}
