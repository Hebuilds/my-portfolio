import './styles/tokens.css';
import './styles/base.css';
import './styles/work.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { env, esc } from './core/env';
import { trackLoading } from './core/ready';
import { initScroll } from './core/scroll';
import { projects } from './site';
import { dropIn, initLetters } from './ui/letters';
import { Loader } from './ui/loader';
import { initRequest } from './ui/request';
import { mountShell } from './ui/shell';
import { initVideos, videoFrame } from './ui/videos';

/* The All work page: every project in src/site.ts, each with its recording. */

const loader = new Loader();
trackLoading(loader, ['/tex/lime.webp', '/tex/ink.webp', '/brand/02_noirgrid_dark_horizontal.png']);

mountShell();
initRequest();
initScroll();

const tilts = [-1.6, 1.3, -0.9, 1.7, -1.3, 1, -1.5];
const grid = document.querySelector<HTMLElement>('[data-work]');
// tools/pages.mjs writes the tiles into the page (so search engines and AI tools can read them);
// they are only built here if that has not happened
if (grid && !grid.querySelector('.wtile')) {
  grid.innerHTML = projects
    .map((p, i) => {
      const tags = p.tags
        .split('•')
        .map((t) => `<span>${esc(t.trim())}</span>`)
        .join('');
      // a project without a public address simply has no button
      const go = p.link
        ? `<a class="btn btn--lime wtile__go" href="${esc(p.link)}" target="_blank" rel="noopener">Visit site <i aria-hidden="true">↗</i></a>`
        : `<p class="wtile__quiet hand">no public link for this one</p>`;
      return `
      <article class="wtile">
        <div class="wtile__media" style="--r:${tilts[i % tilts.length]}deg">
          <span class="wtile__no d" aria-hidden="true">${i + 1}</span>
          ${videoFrame(esc(p.image), esc(p.video), `${esc(p.title)}: a recording of the site`)}
        </div>
        <div class="wtile__body">
          <h2 class="wtile__title d"><a href="/work/${esc(p.id)}/">${esc(p.title)}</a></h2>
          <p class="wtile__tags">${tags}</p>
          <p class="wtile__blurb">${esc(p.blurb)}</p>
          <div class="wtile__btns">
            <a class="btn btn--line wtile__more" href="/work/${esc(p.id)}/">The story <i aria-hidden="true">→</i></a>
            ${go}
          </div>
        </div>
      </article>`;
    })
    .join('');
}
const count = document.querySelector<HTMLElement>('[data-count]');
if (count) count.textContent = `${projects.length} projects, each one live`;

initLetters();
initVideos();

// tiles lean into place as they arrive
if (!env.reduced)
  document.querySelectorAll<HTMLElement>('.wtile').forEach((tile, i) => {
    gsap.from(tile, {
      opacity: 0,
      y: 50,
      rotation: i % 2 ? 3 : -3,
      duration: 0.9,
      ease: 'back.out(1.3)',
      scrollTrigger: { trigger: tile, start: 'top 90%', once: true },
    });
  });

const words = [...document.querySelectorAll<HTMLElement>('.whero__title [data-letters]')];
const rest = document.querySelectorAll<HTMLElement>('.whero__home, .whero .eyebrow, .whero__sub');
if (!env.reduced) gsap.set(rest, { opacity: 0, y: 22 });

loader.ready.then(() => {
  ScrollTrigger.refresh();
  loader.out(() => {
    words.forEach((w, i) => dropIn([...w.querySelectorAll<HTMLElement>('.ltr')], { delay: 0.05 + i * 0.2, stagger: 0.06 }));
    if (!env.reduced) gsap.to(rest, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.1, delay: 0.45 });
  });
});
window.addEventListener('load', () => ScrollTrigger.refresh());
