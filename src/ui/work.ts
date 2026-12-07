import gsap from 'gsap';
import { env } from '../core/env';
import { onTheme } from '../core/theme';
import { extras, projects, services, site } from '../site';
import { drawBanner, drawPanel, drawPoster } from './posters';
import { esc } from './text';

/** Title and small picture for a project id (or one of the extra reference pictures). */
function ref(id: string): { title: string; thumb: string; target: string } | null {
  const p = projects.find((x) => x.id === id);
  if (p) return { title: p.title, thumb: p.thumb, target: `#work-${p.id}` };
  const e = extras[id];
  return e ? { title: e.title, thumb: e.thumb, target: '#work-ibg' } : null;
}

/** Build everything that is driven by src/site.ts: the project grid, the "recent work" row, the services list. */
export function buildWork() {
  const grid = document.querySelector<HTMLElement>('[data-work-grid]');
  if (grid) {
    grid.innerHTML = projects
      .map((p, i) => {
        const media = p.image
          ? `<img src="${esc(p.image)}" alt="${esc(p.title)} — screenshot of the site" width="1280" height="826" loading="lazy" decoding="async" />` +
            (p.video ? `<video muted loop playsinline preload="none" data-src="${esc(p.video)}" aria-hidden="true" tabindex="-1"></video>` : '')
          : `<canvas aria-hidden="true"></canvas>`;
        const inner = `
          <div class="work__thumb" data-gl="tile">${media}${p.video ? '<button class="work__play" type="button" hidden>Play preview</button>' : ''}</div>
          <div class="work__line">
            <span class="work__no">${String(i + 1).padStart(2, '0')}</span>
            <h3 class="work__title"><span class="work__arrow" aria-hidden="true">${p.link ? '↗' : '→'}</span><span>${esc(p.title)}</span></h3>
            <p class="work__tags"><span>${esc(p.tags)}</span><span>${esc(p.year)}</span></p>
            <p class="work__blurb">${esc(p.blurb)}</p>
            ${p.link ? '<span class="work__visit">Visit the live site <i aria-hidden="true">↗</i></span>' : ''}
          </div>`;
        const cls = `work__item${i === 0 ? ' work__item--lead' : ''}`;
        return p.link
          ? `<a class="${cls}" id="work-${esc(p.id)}" href="${esc(p.link)}" target="_blank" rel="noopener" data-project="${i}">${inner}</a>`
          : `<article class="${cls}" id="work-${esc(p.id)}" data-project="${i}">${inner}</article>`;
      })
      .join('');
  }

  // the row of names under the hero
  const recent = document.querySelector<HTMLElement>('[data-recent]');
  if (recent) {
    recent.innerHTML = projects
      .map(
        (p) =>
          `<li><a class="recent__item" href="#work-${esc(p.id)}" data-scroll-to="#work-${esc(p.id)}"><img src="${esc(p.thumb)}" alt="" width="480" height="310" loading="lazy" decoding="async" /><span>${esc(p.title)}</span></a></li>`,
      )
      .join('');
  }

  document
    .querySelector<HTMLElement>('[data-socials]')
    ?.insertAdjacentHTML(
      'beforeend',
      site.socials.map((s) => `<a href="${esc(s.href)}" target="_blank" rel="noopener"><span class="ulink">${esc(s.label)}</span></a>`).join(''),
    );

  const list = document.querySelector<HTMLElement>('[data-services]');
  if (list) {
    list.innerHTML = services
      .map((s, i) => {
        const refs = s.examples.map(ref).filter((r) => !!r);
        const eg = refs.length
          ? `<span class="service__eg">${refs.map((r) => `<img src="${esc(r.thumb)}" alt="" width="480" height="310" loading="lazy" decoding="async" />`).join('')}<span>Built before: ${esc(refs.map((r) => r.title).join(', '))}</span></span>`
          : '';
        return `
        <li>
          <a class="service" href="#request" data-scroll-to="#request" data-pick="${esc(s.id)}" data-peek="${esc(refs.map((r) => r.thumb).join('|'))}">
            <span class="service__no">${String(i + 1).padStart(2, '0')}</span>
            <span class="service__title">${esc(s.title)}</span>
            <span class="service__body">${esc(s.body)}${eg}</span>
            <span class="service__go"><span>Request this</span><i aria-hidden="true">→</i></span>
          </a>
        </li>`;
      })
      .join('');
  }
}

/** Draw the lime artwork and any placeholder posters (needs the display font, so call after fonts are ready). */
export function drawPlaceholders() {
  const draw = () => {
    document.querySelectorAll<HTMLElement>('.work__item').forEach((item) => {
      const canvas = item.querySelector('canvas');
      const i = Number(item.dataset.project);
      if (canvas) drawPoster(canvas, projects[i], i);
    });
    const banner = document.querySelector<HTMLCanvasElement>('.banner__frame canvas');
    if (banner) drawBanner(banner);
    const panel = document.querySelector<HTMLCanvasElement>('.request__bg');
    if (panel) drawPanel(panel);
    window.dispatchEvent(new Event('posters:redraw'));
  };
  draw();
  onTheme(draw);
}

/**
 * The recordings. A video is only fetched and played while its tile is on screen.
 * Phones, data-saver and reduced motion get the still picture and a "Play preview" button instead.
 */
export function initVideos() {
  const auto = !env.lite && !env.saveData && !env.reduced;
  const start = (v: HTMLVideoElement) => {
    if (!v.src && v.dataset.src) v.src = v.dataset.src;
    v.play().catch(() => undefined);
  };
  const thumbs = [...document.querySelectorAll<HTMLElement>('.work__thumb')].filter((t) => t.querySelector('video'));
  thumbs.forEach((t) => {
    const v = t.querySelector('video')!;
    v.addEventListener('playing', () => t.classList.add('is-playing'));
    const btn = t.querySelector<HTMLButtonElement>('.work__play');
    if (!auto && btn) {
      btn.hidden = false;
      btn.addEventListener('click', (e) => {
        // the tile itself is a link: this button must not follow it
        e.preventDefault();
        e.stopPropagation();
        btn.hidden = true;
        thumbs.forEach((o) => delete o.dataset.wanted);
        t.dataset.wanted = '1';
        pick();
      });
    }
  });
  // Only one recording plays at a time — the tile most in view. Decoding and uploading
  // several videos at once is what made hovering and scrolling stutter.
  const seen = new Map<HTMLElement, number>();
  const pick = () => {
    let best: HTMLElement | null = null;
    let most = 0.3;
    seen.forEach((r, t) => {
      if ((auto || t.dataset.wanted) && r > most) {
        most = r;
        best = t;
      }
    });
    thumbs.forEach((t) => {
      const v = t.querySelector('video')!;
      if (t === best) start(v);
      else if (!v.paused) v.pause();
    });
  };
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) seen.set(e.target as HTMLElement, e.isIntersecting ? e.intersectionRatio : 0);
      pick();
    },
    { threshold: [0, 0.3, 0.5, 0.7, 0.9, 1] },
  );
  thumbs.forEach((t) => io.observe(t));
}

/** Hovering a service row shows what was built of that kind, on a card that follows the cursor. */
export function initPeek() {
  if (env.touch) return;
  const peek = document.createElement('div');
  peek.className = 'peek';
  peek.setAttribute('aria-hidden', 'true');
  document.body.appendChild(peek);
  const xTo = gsap.quickTo(peek, 'x', { duration: env.reduced ? 0 : 0.5, ease: 'power3.out' });
  const yTo = gsap.quickTo(peek, 'y', { duration: env.reduced ? 0 : 0.5, ease: 'power3.out' });
  let current = '';
  document.querySelectorAll<HTMLElement>('.service[data-peek]').forEach((row) => {
    const srcs = (row.dataset.peek ?? '').split('|').filter(Boolean);
    if (!srcs.length) return;
    row.addEventListener('pointerenter', (e) => {
      if (current !== row.dataset.peek) {
        current = row.dataset.peek!;
        peek.innerHTML = srcs.map((s) => `<img src="${esc(s)}" alt="" />`).join('');
      }
      gsap.set(peek, { x: e.clientX, y: e.clientY });
      peek.classList.add('is-on');
    });
    row.addEventListener('pointermove', (e) => {
      xTo(e.clientX);
      yTo(e.clientY);
    });
    row.addEventListener('pointerleave', () => peek.classList.remove('is-on'));
  });
}
