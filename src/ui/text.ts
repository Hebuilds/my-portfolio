import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { env } from '../core/env';

gsap.registerPlugin(SplitText, ScrollTrigger);

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** Hover roll: every letter is doubled and slides up, one after another. */
export function initRoll(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>('[data-roll]').forEach((el) => buildRoll(el));
}
export function buildRoll(el: HTMLElement, text = el.textContent ?? '') {
  el.setAttribute('aria-label', text);
  el.classList.add('roll');
  el.innerHTML = [...text]
    .map((ch, i) => `<span class="roll__c" aria-hidden="true" style="--i:${i}" data-ch="${esc(ch)}">${esc(ch)}</span>`)
    .join('');
}

const reveals = new Map<HTMLElement, { play: () => void }>();

/** Masked line reveals. Lines are re-split automatically on resize / font load. */
export function initReveal() {
  document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
    const manual = !!el.closest('.hero');
    let played = false;
    let lines: Element[] = [];
    const show = (animate: boolean) => {
      if (!lines.length) return;
      if (!animate || env.reduced) gsap.set(lines, { yPercent: 0 });
      else gsap.fromTo(lines, { yPercent: 115 }, { yPercent: 0, duration: 1.25, ease: 'expo.out', stagger: 0.085, overwrite: true });
    };
    SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      linesClass: 'rl',
      autoSplit: true,
      onSplit(self) {
        lines = self.lines;
        self.masks.forEach((m) => m.classList.add('rl-mask'));
        gsap.set(el, { visibility: 'visible' });
        if (played) show(false);
        else gsap.set(lines, { yPercent: 115 });
      },
    });
    const play = () => {
      if (played) return;
      played = true;
      show(true);
    };
    reveals.set(el, { play });
    if (!manual) ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: play });
  });
}

export function playReveal(selector: string) {
  document.querySelectorAll<HTMLElement>(selector).forEach((el) => reveals.get(el)?.play());
}
