import gsap from 'gsap';
import { env, esc } from '../core/env';

let uid = 0;

/** A round label: big word(s) in the middle, small text running round the rim. */
export function sticker(label: string, rim: string, cls = '', attrs = ''): string {
  const id = `rim${uid++}`;
  return `<div class="sticker ${cls}" ${attrs}>
    <svg viewBox="0 0 200 200" aria-hidden="true"><defs><path id="${id}" d="M100,100 m-80,0 a80,80 0 1,1 160,0 a80,80 0 1,1 -160,0"/></defs>
      <text><textPath href="#${id}" textLength="494" lengthAdjust="spacing">${esc(rim)}</textPath></text></svg>
    <b>${label}</b>
  </div>`;
}

interface Disc {
  el: HTMLElement;
  r: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  va: number;
  wake: number;
}

/**
 * The pit at the bottom of the footer: stickers drop in from above, bump into each other
 * and settle. A few circles and a floor — small enough to write by hand, light enough for
 * any phone. It only runs while the pit is on screen and stops once everything is at rest.
 */
export function initPit(pit: HTMLElement) {
  const els = [...pit.querySelectorAll<HTMLElement>('.sticker')];
  if (!els.length) return;
  let W = 0;
  let H = 0;
  let discs: Disc[] = [];
  let running = false;
  let rest = 0;
  let t = 0;

  const layout = () => {
    W = pit.clientWidth;
    H = pit.clientHeight;
    // they wait above the top of the footer, where its curved edge hides them, and fall the whole way down
    const above = pit.offsetTop;
    discs = els.map((el, i) => {
      const r = el.offsetWidth / 2;
      return {
        el,
        r,
        // spread across the width, stacked above the pit, each released a beat after the last
        x: W * ((i + 0.5) / els.length) + (i % 2 ? 18 : -18),
        y: -above - r - (i % 3) * 70,
        vx: (i % 2 ? -1 : 1) * (40 + i * 22),
        vy: 0,
        a: (i * 47) % 360,
        va: 0,
        wake: i * 0.11,
      };
    });
  };

  const draw = () => {
    for (const d of discs) d.el.style.transform = `translate3d(${(d.x - d.r).toFixed(1)}px,${(d.y - d.r).toFixed(1)}px,0) rotate(${d.a.toFixed(1)}deg)`;
  };

  /** No motion wanted: just lay them along the floor. */
  const place = () => {
    let x = 0;
    const total = discs.reduce((s, d) => s + d.r * 2, 0);
    const gap = Math.max(-30, (W - total) / (discs.length + 1));
    x = gap;
    discs.forEach((d, i) => {
      d.x = x + d.r;
      d.y = H - d.r;
      d.a = i % 2 ? 8 : -10;
      x += d.r * 2 + gap;
    });
    draw();
  };

  const step = (dt: number) => {
    t += dt;
    let energy = 0;
    for (const d of discs) {
      if (t < d.wake) continue;
      d.vy += 2400 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      // walls and floor
      if (d.x < d.r) {
        d.x = d.r;
        d.vx = Math.abs(d.vx) * 0.45;
      } else if (d.x > W - d.r) {
        d.x = W - d.r;
        d.vx = -Math.abs(d.vx) * 0.45;
      }
      if (d.y > H - d.r) {
        d.y = H - d.r;
        d.vy = d.vy > 140 ? -d.vy * 0.32 : 0;
        d.vx *= 0.985;
        // rolling: on the floor a disc turns as far as it travels
        d.va = (d.vx / d.r) * 57.3;
      }
    }
    // discs push each other apart and trade a little speed
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < discs.length; i++)
        for (let j = i + 1; j < discs.length; j++) {
          const a = discs[i];
          const b = discs[j];
          if (t < a.wake || t < b.wake) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          // they may overlap a little, like stickers piled on each other
          const min = (a.r + b.r) * 0.9;
          const d2 = dx * dx + dy * dy;
          if (d2 >= min * min || d2 === 0) continue;
          const d = Math.sqrt(d2);
          const nx = dx / d;
          const ny = dy / d;
          const push = (min - d) / 2;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
          const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rel < 0) {
            const imp = -rel * 0.62;
            a.vx -= nx * imp;
            a.vy -= ny * imp;
            b.vx += nx * imp;
            b.vy += ny * imp;
          }
        }
    for (const d of discs) {
      if (t < d.wake) continue;
      d.a += d.va * dt;
      d.va *= 0.985;
      energy += Math.abs(d.vx) + Math.abs(d.vy);
    }
    draw();
    // everything has come to rest: stop spending frames on it
    rest = energy < 14 * discs.length && t > 1.2 ? rest + dt : 0;
    if (rest > 0.6) stop();
  };

  const tick = (_time: number, deltaMs: number) => step(Math.min(0.032, deltaMs / 1000));
  const start = () => {
    if (running) return;
    running = true;
    rest = 0;
    gsap.ticker.add(tick);
  };
  const stop = () => {
    if (!running) return;
    running = false;
    gsap.ticker.remove(tick);
  };

  layout();
  if (env.reduced) place();
  else draw();

  let dropped = false;
  new IntersectionObserver(
    (entries) => {
      const on = entries.some((e) => e.isIntersecting);
      if (env.reduced) return;
      if (on && !dropped) {
        dropped = true;
        t = 0;
        start();
      } else if (!on) stop();
      else if (rest <= 0.6) start();
    },
    { threshold: 0.15 },
  ).observe(pit);

  // a nudge with the mouse sends a sticker hopping
  if (!env.touch && !env.reduced)
    discs.forEach((d, i) =>
      els[i].addEventListener('pointerenter', () => {
        const disc = discs[i];
        disc.vy = -520;
        disc.vx += (Math.random() - 0.5) * 420;
        rest = 0;
        start();
      }),
    );

  let lastW = pit.clientWidth;
  window.addEventListener('resize', () => {
    if (pit.clientWidth === lastW) return;
    lastW = pit.clientWidth;
    layout();
    if (env.reduced) place();
    else if (dropped) {
      t = 0;
      rest = 0;
      start();
    }
  });
}
