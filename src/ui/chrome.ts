/**
 * The menu: full screen, opening from the N-mark button, which folds into an ×.
 * Big numbered links on the left; on the right, a preview of whichever link is
 * hovered or focused. Closes on Esc and on any link; focus stays inside while open.
 */
export function initMenu() {
  const html = document.documentElement;
  const toggle = document.querySelector<HTMLButtonElement>('.menu-toggle')!;
  const menu = document.querySelector<HTMLElement>('.menu')!;
  const pics = [...menu.querySelectorAll<HTMLElement>('[data-preview-img]')];
  const cap = menu.querySelector<HTMLElement>('[data-preview-cap]');
  let open = false;
  let loaded = false;

  const show = (key: string, caption: string) => {
    pics.forEach((p) => p.classList.toggle('is-on', p.dataset.previewImg === key));
    if (cap) cap.textContent = caption;
  };
  menu.querySelectorAll<HTMLAnchorElement>('[data-preview]').forEach((a) => {
    const go = () => show(a.dataset.preview!, a.querySelector('em')?.textContent ?? '');
    a.addEventListener('pointerenter', go);
    a.addEventListener('focus', go);
  });

  const focusables = () => [...menu.querySelectorAll<HTMLElement>('a[href], button:not([hidden])')].filter((el) => !el.hidden);
  const set = (next: boolean) => {
    if (next === open) return;
    open = next;
    if (open && !loaded) {
      // the preview pictures are only fetched the first time someone opens the menu
      loaded = true;
      menu.querySelectorAll<HTMLImageElement>('img[data-src]').forEach((img) => (img.src = img.dataset.src!));
    }
    html.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.setAttribute('aria-hidden', String(!open));
    if (open) window.setTimeout(() => focusables()[0]?.focus({ preventScroll: true }), 80);
    else if (menu.contains(document.activeElement)) toggle.focus({ preventScroll: true });
  };

  toggle.addEventListener('click', () => set(!open));
  window.addEventListener('menu:close', () => set(false));
  window.addEventListener('keydown', (e) => {
    if (!open) return;
    if (e.key === 'Escape') return set(false);
    if (e.key !== 'Tab') return;
    // keep Tab inside the menu (and its toggle)
    const list = [toggle, ...focusables()];
    const i = list.indexOf(document.activeElement as HTMLElement);
    const next = e.shiftKey ? (i <= 0 ? list.length - 1 : i - 1) : i === list.length - 1 ? 0 : i + 1;
    e.preventDefault();
    list[next].focus();
  });
}
