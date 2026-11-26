/**
 * Light is the design. "Invert colour" is an opt-in toggle that swaps ink and
 * paper; it is never chosen automatically (the system's dark mode is ignored).
 */

const KEY = 'ng-invert';
const listeners: Array<(inverted: boolean) => void> = [];

export const theme = {
  inverted: document.documentElement.dataset.theme === 'invert',
};

/** Brand colours as they stand for the current mode. */
export const brand = {
  get paper() {
    return theme.inverted ? '#0B0D12' : '#F4F5F1';
  },
  get ink() {
    return theme.inverted ? '#F4F5F1' : '#0B0D12';
  },
  get frame() {
    return theme.inverted ? '#151920' : '#E6E8E0';
  },
  get card() {
    return theme.inverted ? '#171B22' : '#FFFFFF';
  },
  get mist() {
    return theme.inverted ? '#1F242D' : '#E3E5DD';
  },
  lime: '#A6D800',
};

export function onTheme(fn: (inverted: boolean) => void) {
  listeners.push(fn);
}

export function setInverted(next: boolean) {
  if (next === theme.inverted) return;
  theme.inverted = next;
  const html = document.documentElement;
  if (next) html.dataset.theme = 'invert';
  else delete html.dataset.theme;
  try {
    if (next) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    /* private mode: the choice just lasts for this visit */
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', brand.paper);
  document.querySelectorAll<HTMLButtonElement>('[data-invert]').forEach((b) => b.setAttribute('aria-pressed', String(next)));
  listeners.forEach((fn) => fn(next));
}

export function initTheme() {
  document.querySelectorAll<HTMLButtonElement>('[data-invert]').forEach((b) => {
    b.setAttribute('aria-pressed', String(theme.inverted));
    b.addEventListener('click', () => setInverted(!theme.inverted));
  });
}
