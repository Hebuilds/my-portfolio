import { env } from '../core/env';

/**
 * The recordings. Only one plays at a time — the one most in view — and a file is only
 * fetched when its turn comes. Phones, data-saver and reduced motion keep the still and
 * get a "Play" button instead, so nothing heavy starts by itself on a small device.
 */
export function initVideos(root: ParentNode = document) {
  const auto = !env.touch && !env.saveData && !env.reduced;
  const frames = [...root.querySelectorAll<HTMLElement>('[data-video]')].filter((f) => !f.dataset.videoReady);
  if (!frames.length) return;
  const seen = new Map<HTMLElement, number>();
  const all = () => [...document.querySelectorAll<HTMLElement>('[data-video]')];

  const start = (f: HTMLElement) => {
    const v = f.querySelector('video');
    if (!v) return;
    if (!v.src && v.dataset.src) v.src = v.dataset.src;
    v.play().catch(() => undefined);
  };
  const pick = () => {
    let best: HTMLElement | null = null;
    let most = 0.35;
    seen.forEach((ratio, f) => {
      if (!f.isConnected) return void seen.delete(f);
      if ((auto || f.dataset.wanted) && ratio > most) {
        most = ratio;
        best = f;
      }
    });
    for (const f of all()) {
      const v = f.querySelector('video');
      if (!v) continue;
      if (f === best) start(f);
      else if (!v.paused) v.pause();
    }
  };

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) seen.set(e.target as HTMLElement, e.isIntersecting ? e.intersectionRatio : 0);
      pick();
    },
    { threshold: [0, 0.35, 0.6, 0.85, 1] },
  );

  frames.forEach((f) => {
    f.dataset.videoReady = '1';
    const v = f.querySelector('video');
    if (!v) return;
    v.addEventListener('playing', () => f.classList.add('is-playing'));
    v.addEventListener('pause', () => f.classList.remove('is-playing'));
    const btn = f.querySelector<HTMLButtonElement>('[data-play]');
    if (btn) {
      btn.hidden = auto;
      btn.addEventListener('click', (e) => {
        // the frame may sit inside a link: this button must not follow it
        e.preventDefault();
        e.stopPropagation();
        const playing = !v.paused;
        all().forEach((o) => delete o.dataset.wanted);
        if (!playing) f.dataset.wanted = '1';
        btn.textContent = playing ? 'Play' : 'Pause';
        pick();
      });
    }
    io.observe(f);
  });
}

/** Markup for a recording inside a rounded frame: the still first, the video on top once it runs. */
export function videoFrame(image: string, video: string, alt: string, cls = ''): string {
  return `<div class="vframe ${cls}" data-video>
    <img src="${image}" alt="${alt}" width="1280" height="826" loading="lazy" decoding="async" />
    <video muted loop playsinline preload="none" data-src="${video}" aria-hidden="true" tabindex="-1"></video>
    <button class="vframe__play" type="button" data-play hidden>Play</button>
  </div>`;
}
