import gsap from 'gsap';
import { env, esc } from '../core/env';
import { play } from '../core/sound';
import { projects } from '../site';
import { dropIn, splitLetters } from './letters';
import { sticker } from './stickers';
import { initVideos, videoFrame } from './videos';

/**
 * Featured work: three projects, one on stage at a time. Its name is set giant behind a
 * rounded screen playing the recording; two stills lean in from the sides. Switch with the
 * round thumbs, the arrows, the arrow keys, or a swipe.
 */
export function initFeatured() {
  const root = document.querySelector<HTMLElement>('[data-featured]');
  if (!root) return;
  const list = projects.filter((p) => p.featured).slice(0, 3);
  if (!list.length) return;

  root.innerHTML = `
    <div class="feat__stage" data-stage>
      <p class="feat__word d" data-word aria-hidden="true"></p>
      <div class="feat__screen" data-screen></div>
      <img class="feat__side feat__side--a" data-a alt="" width="800" height="516" loading="lazy" decoding="async" />
      <img class="feat__side feat__side--b" data-b alt="" width="800" height="516" loading="lazy" decoding="async" />
      <a class="feat__visit" data-visit target="_blank" rel="noopener">${sticker('Visit<br>↗', 'OPEN THE LIVE SITE • OPEN THE LIVE SITE •', 'sticker--ink')}</a>
    </div>
    <div class="feat__info">
      <p class="eyebrow" data-count></p>
      <h3 class="feat__title d" data-title></h3>
      <p class="feat__tags" data-tags></p>
      <p class="feat__blurb" data-blurb></p>
      <a class="feat__more" data-more>The story <i aria-hidden="true">→</i></a>
    </div>
    <div class="feat__picker" role="tablist" aria-label="Featured projects">
      <button class="feat__arrow" type="button" data-prev aria-label="Previous project">←</button>
      ${list
        .map(
          (p, i) =>
            `<button class="feat__thumb" type="button" role="tab" data-go="${i}" aria-label="${esc(p.title)}"><img src="${esc(p.thumb)}" alt="" width="480" height="310" loading="lazy" decoding="async" /></button>`,
        )
        .join('')}
      <button class="feat__arrow" type="button" data-next aria-label="Next project">→</button>
    </div>`;

  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const stage = q('[data-stage]');
  const word = q('[data-word]');
  const screen = q('[data-screen]');
  const a = q<HTMLImageElement>('[data-a]');
  const b = q<HTMLImageElement>('[data-b]');
  const visit = q<HTMLAnchorElement>('[data-visit]');
  const thumbs = [...root.querySelectorAll<HTMLElement>('[data-go]')];
  let index = -1;
  let busy = false;

  const fill = (i: number) => {
    const p = list[i];
    word.textContent = p.title;
    // a short name is set bigger, so it fills the same space a two-line name does
    word.classList.toggle('is-short', p.title.length <= 8);
    dropIn(splitLetters(word, 1.1), { stagger: 0.03 });
    screen.innerHTML = videoFrame(esc(p.image), esc(p.video), `${esc(p.title)}: a recording of the site`);
    initVideos(screen);
    a.src = p.stills[0];
    b.src = p.stills[1];
    visit.hidden = !p.link;
    if (p.link) visit.href = p.link;
    visit.setAttribute('aria-label', `Visit ${p.title}`);
    q('[data-count]').textContent = `${String(i + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
    q('[data-title]').textContent = p.title;
    q('[data-tags]').innerHTML = p.tags
      .split('•')
      .map((t) => `<span>${esc(t.trim())}</span>`)
      .join('');
    q('[data-blurb]').textContent = p.blurb;
    const more = q<HTMLAnchorElement>('[data-more]');
    more.href = `/work/${p.id}/`;
    more.setAttribute('aria-label', `The story of ${p.title}`);
    thumbs.forEach((t, k) => {
      t.classList.toggle('is-on', k === i);
      t.setAttribute('aria-selected', String(k === i));
    });
  };

  const go = (next: number, dir = 1) => {
    const i = (next + list.length) % list.length;
    if (i === index) return play('press');
    if (busy) return;
    // air moving the way the slide goes (not for the first one, set as the page opens)
    if (index >= 0) play('swish', { dir });
    if (index < 0 || env.reduced) {
      index = i;
      return fill(i);
    }
    busy = true;
    index = i;
    const parts = [screen, a, b, visit];
    // the old project leaves to one side with a turn; the new one swings in from the other
    gsap.to(parts, {
      xPercent: -18 * dir,
      rotation: -7 * dir,
      opacity: 0,
      duration: 0.32,
      ease: 'power2.in',
      stagger: 0.03,
      onComplete: () => {
        fill(i);
        gsap.fromTo(
          parts,
          { xPercent: 22 * dir, rotation: 9 * dir, opacity: 0 },
          { xPercent: 0, rotation: 0, opacity: 1, duration: 0.7, ease: 'back.out(1.5)', stagger: 0.05, clearProps: 'transform,opacity', onComplete: () => (busy = false) },
        );
      },
    });
    gsap.fromTo(root.querySelector('.feat__info'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, delay: 0.35, ease: 'power2.out' });
  };

  thumbs.forEach((t) => t.addEventListener('click', () => go(Number(t.dataset.go), Number(t.dataset.go) > index ? 1 : -1)));
  q('[data-prev]').addEventListener('click', () => go(index - 1, -1));
  q('[data-next]').addEventListener('click', () => go(index + 1, 1));
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') go(index - 1, -1);
    else if (e.key === 'ArrowRight') go(index + 1, 1);
  });

  // swipe sideways on the stage (up-and-down still scrolls the page)
  let sx = 0;
  let sy = 0;
  stage.addEventListener('pointerdown', (e) => {
    sx = e.clientX;
    sy = e.clientY;
  });
  stage.addEventListener('pointerup', (e) => {
    const dx = e.clientX - sx;
    const dy = e.clientY - sy;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) go(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });

  go(0);
}
