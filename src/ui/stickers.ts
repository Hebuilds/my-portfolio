import gsap from 'gsap';
import { env, esc } from '../core/env';
import { play } from '../core/sound';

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
  /** how hard a shake throws this one: each a little different, so they scatter */
  k: number;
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
  /** how far above the pit the footer starts: the ceiling a thrown sticker bounces off */
  let roof = 0;
  let visible = false;
  /** the phone's latest shake, in m/s², and when (on the pit's clock) it stops counting */
  const jolt = { x: 0, y: 0, z: 0, until: 0 };

  const layout = () => {
    W = pit.clientWidth;
    H = pit.clientHeight;
    // they wait above the top of the footer, where its curved edge hides them, and fall the whole way down
    const above = pit.offsetTop;
    roof = above;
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
        k: 0.7 + ((i * 37) % 7) / 10,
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
    const shaking = t < jolt.until;
    // the hardest knock this frame (speed, where, how big): it is the one you hear
    let hit = 0;
    let hx = 0;
    let hr = 0;
    const knock = (v: number, x: number, r: number) => {
      if (v <= hit) return;
      hit = v;
      hx = x;
      hr = r;
    };
    for (const d of discs) {
      if (t < d.wake) continue;
      d.vy += 2400 * dt;
      if (shaking) {
        // the phone jerks one way, what is inside it is left behind and goes the other
        const f = 520 * d.k * dt;
        d.vx += (jolt.x + jolt.z * (d.k > 1 ? 0.5 : -0.5)) * f;
        d.vy += (jolt.y - Math.abs(jolt.z) * 0.8 - Math.abs(jolt.x) * 0.45) * f;
        d.va += jolt.x * d.k * 14 * dt;
        d.vx = Math.max(-2600, Math.min(2600, d.vx));
        d.vy = Math.max(-2600, Math.min(2600, d.vy));
      }
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      // walls and floor
      if (d.x < d.r) {
        knock(Math.abs(d.vx), d.x, d.r);
        d.x = d.r;
        d.vx = Math.abs(d.vx) * 0.45;
      } else if (d.x > W - d.r) {
        knock(Math.abs(d.vx), d.x, d.r);
        d.x = W - d.r;
        d.vx = -Math.abs(d.vx) * 0.45;
      }
      if (d.y < d.r - roof && d.vy < 0 && dropped) {
        // the top of the footer
        knock(-d.vy, d.x, d.r);
        d.y = d.r - roof;
        d.vy = -d.vy * 0.4;
      }
      if (d.y > H - d.r) {
        knock(d.vy, d.x, d.r);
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
            knock(-rel, (a.x + b.x) / 2, (a.r + b.r) / 2);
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
    // a real hit knocks (one resting on another stays quiet); bigger stickers sound lower,
    // and the sound sits left or right where it happened
    if (hit > 220) play('bump', { s: hit / 2200, size: (hr - 45) / 40, pan: ((hx / W) * 2 - 1) * 0.8 });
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

  let dropped = false;
  layout();
  if (env.reduced) place();
  else draw();

  new IntersectionObserver(
    (entries) => {
      const on = entries.some((e) => e.isIntersecting);
      visible = on;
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
        play('hop', { pan: ((disc.x / W) * 2 - 1) * 0.8 });
        rest = 0;
        start();
      }),
    );

  // on a phone: shake it and the stickers are thrown around the footer, as if they were inside it
  const hint = pit.parentElement?.querySelector<HTMLElement>('[data-shake]');
  type Motion = { requestPermission?: () => Promise<string> };
  const DM = (window as unknown as { DeviceMotionEvent?: Motion }).DeviceMotionEvent;
  if (env.touch && !env.reduced && hint) {
    // gravity, averaged out, for phones that only report movement with gravity mixed in
    let gx = 0;
    let gy = 0;
    let gz = 0;
    let felt = false;
    const onMotion = (e: DeviceMotionEvent) => {
      if (!dropped || !visible) return;
      let ax: number;
      let ay: number;
      let az: number;
      const a = e.acceleration;
      if (a && a.x != null && a.y != null) {
        ax = a.x;
        ay = a.y;
        az = a.z ?? 0;
      } else {
        const g = e.accelerationIncludingGravity;
        if (!g || g.x == null || g.y == null) return;
        gx += (g.x - gx) * 0.1;
        gy += (g.y - gy) * 0.1;
        gz += ((g.z ?? 0) - gz) * 0.1;
        ax = g.x - gx;
        ay = g.y - gy;
        az = (g.z ?? 0) - gz;
      }
      // a phone being carried or tapped stays under this; a shake goes well over
      if (Math.hypot(ax, ay, az) < 5) return;
      // the sensor's axes are fixed to the phone: turn them to match a sideways screen
      const turn = ((screen.orientation?.angle ?? 0) * Math.PI) / 180;
      jolt.x = -(ax * Math.cos(turn) + ay * Math.sin(turn));
      jolt.y = -ax * Math.sin(turn) + ay * Math.cos(turn);
      jolt.z = az;
      jolt.until = t + 0.12;
      play('throw', { s: Math.hypot(ax, ay, az) / 25 });
      rest = 0;
      start();
      if (!felt) {
        felt = true;
        hint.classList.add('is-on');
      }
    };
    /** a tap on the hint throws them too: a taste of it, and the fallback where there is no sensor */
    const toss = () => {
      if (!dropped) return;
      discs.forEach((d, i) => {
        d.vy = -900 - d.k * 700;
        d.vx += (i % 2 ? 1 : -1) * (200 + d.k * 420);
      });
      play('throw', { s: 0.8 });
      rest = 0;
      start();
    };
    const listen = () => {
      window.removeEventListener('devicemotion', onMotion);
      window.addEventListener('devicemotion', onMotion);
    };
    hint.hidden = false;
    // most phones report their movement straight away
    if (DM) listen();
    hint.addEventListener('click', () => {
      toss();
      // iPhones only hand over the motion sensor after a tap and a yes from the visitor
      if (felt || !DM || typeof DM.requestPermission !== 'function') return;
      DM.requestPermission()
        .then((answer) => {
          if (answer === 'granted') listen();
        })
        .catch(() => {});
    });
  }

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
