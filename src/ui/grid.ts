import { env } from '../core/env';
import { grid } from '../core/grid';
import { scrollY } from '../core/scroll';

/**
 * A thin crosshair that follows the cursor. Its vertical hair snaps to the
 * nearest grid line; the label reads the column and the page height, like a
 * drawing board. Desktop only, and it steps aside over the form.
 */
export function initCrosshair() {
  if (env.touch || env.reduced) return;
  const root = document.createElement('div');
  root.className = 'xhair';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = '<i class="xhair__v"></i><i class="xhair__h"></i><span class="xhair__label"></span>';
  document.body.appendChild(root);
  const v = root.querySelector<HTMLElement>('.xhair__v')!;
  const h = root.querySelector<HTMLElement>('.xhair__h')!;
  const label = root.querySelector<HTMLElement>('.xhair__label')!;

  let lines: number[] = [];
  const measure = () => (lines = grid.measure().lines());
  measure();
  window.addEventListener('resize', measure);

  let idle = 0;
  let lastText = '';
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      const t = e.target as Element | null;
      // out of the way wherever people read closely or type
      const quiet = !!t?.closest('.rform, .menu, input, textarea, .header');
      root.classList.toggle('is-on', !quiet && document.hasFocus());
      if (quiet) return;
      let k = 0;
      let best = Infinity;
      lines.forEach((x, i) => {
        const d = Math.abs(x - e.clientX);
        if (d < best) {
          best = d;
          k = i;
        }
      });
      const x = lines[k];
      v.style.transform = `translate3d(${x}px,0,0)`;
      h.style.transform = `translate3d(0,${e.clientY}px,0)`;
      const text = `C${String(Math.min(k + 1, grid.cols)).padStart(2, '0')} · ${String(Math.round(scrollY() + e.clientY)).padStart(4, '0')}`;
      if (text !== lastText) label.textContent = lastText = text;
      const right = x > grid.W - 140;
      label.style.transform = `translate3d(${right ? x - label.offsetWidth - 8 : x + 8}px,${e.clientY + 8}px,0)`;
      clearTimeout(idle);
      idle = window.setTimeout(() => root.classList.remove('is-on'), 1600);
    },
    { passive: true },
  );
  document.addEventListener('pointerleave', () => root.classList.remove('is-on'));
}
