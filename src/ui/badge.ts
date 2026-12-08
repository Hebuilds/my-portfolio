import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { clamp, env, lerp, pageLeft, pageTop, smooth } from '../core/env';
import { play } from '../core/sound';

const MARK = (bar: string, tri: string, accent: string) => `
  <g transform="translate(62 62) scale(0.76)" stroke-linejoin="round" stroke-linecap="round">
    <line x1="22" y1="16" x2="78" y2="84" stroke="${bar}" stroke-width="22" />
    <path d="M8 66 L8 92 L32 92 Z" fill="${tri}" stroke="${tri}" stroke-width="7" />
    <path d="M67 8 L93 8 L93 34 Z" fill="${accent}" stroke="${accent}" stroke-width="7" />
  </g>`;

const face = (id: string, disc: string, text: string, core: string, mark: string, rim: string) => `
  <svg viewBox="0 0 200 200" aria-hidden="true">
    <circle cx="100" cy="100" r="100" fill="${disc}" />
    <circle cx="100" cy="100" r="93" fill="none" stroke="${text}" stroke-opacity="0.2" stroke-width="2" />
    <defs><path id="${id}" d="M100,100 m-77,0 a77,77 0 1,1 154,0 a77,77 0 1,1 -154,0" /></defs>
    <text font-family="Barlow Condensed, Arial Narrow, sans-serif" font-weight="900" font-size="15" fill="${text}">
      <textPath href="#${id}" textLength="476" lengthAdjust="spacing">${rim}</textPath>
    </text>
    <circle cx="100" cy="100" r="57" fill="${core}" />
    ${mark}
  </svg>`;

/**
 * The N-mark as a thick badge — Noirgrid's answer to a roll of tape. It is plain HTML:
 * two printed faces and a rim of short panels standing between them in 3D space, so it
 * spins in true perspective, stays razor sharp at any size, and costs a phone almost nothing.
 *
 * It starts on the edge of the hero and, as you scroll, tumbles down across the desk and
 * comes to rest beside the work.
 *
 * On a phone the route is handed to the browser's own scroll engine (see below), because
 * nothing moved by script can keep up with a finger.
 */
export function initBadge(): { enter: () => void } | null {
  const host = document.querySelector<HTMLElement>('[data-badge]');
  const hero = document.querySelector<HTMLElement>('.hero');
  const land = document.querySelector<HTMLElement>('[data-badge-land]');
  if (!host || !hero || !land) return null;

  // phones: 24 wider rim panels instead of 40 — the same look for far less work
  const PANELS = env.touch ? 24 : 40;
  host.style.setProperty('--step', `${360 / PANELS}deg`);
  host.style.setProperty('--pw', String(((Math.PI * 0.994) / PANELS) * 1.06));
  host.innerHTML = `
    <i class="badge__shadow"></i>
    <div class="badge__in"><div class="badge__spin">
      ${Array.from({ length: PANELS }, (_, i) => `<i class="badge__edge" style="--i:${i}"></i>`).join('')}
      <div class="badge__face badge__face--front">${face('bf', '#A6D800', '#0B0D12', '#0B0D12', MARK('#F4F5F1', '#F4F5F1', '#A6D800'), 'NOIRGRID • WEB DESIGNER • KIGALI • RWANDA •')}</div>
      <div class="badge__face badge__face--back">${face('bb', '#0B0D12', '#A6D800', '#A6D800', MARK('#0B0D12', '#0B0D12', '#F4F5F1'), 'DESIGN • BUILD • LAUNCH • DESIGN • BUILD • LAUNCH •')}</div>
    </div></div>`;
  const spin = host.querySelector<HTMLElement>('.badge__spin')!;
  const inner = host.querySelector<HTMLElement>('.badge__in')!;
  const shadow = host.querySelector<HTMLElement>('.badge__shadow')!;

  // ---- its route down the page ----
  let y0 = 0; // page y of its centre at the start
  let yEnd = 0;
  let xEnd = 0; // px offset from the page centre at the end
  let dist = 1; // how far the page scrolls while it travels
  let sway = 0;
  let endScale = 0.6;
  let size = 1;
  const measure = () => {
    size = host.offsetWidth;
    const W = document.documentElement.clientWidth;
    const H = window.innerHeight;
    // resting just above the hero's curved edge, in the room the hero leaves for it
    y0 = pageTop(hero) + hero.offsetHeight - size * 0.52;
    host.style.top = `${y0 - size / 2}px`;
    endScale = env.small ? 0.5 : 0.56;
    yEnd = pageTop(land) + land.offsetHeight / 2;
    xEnd = pageLeft(land) + land.offsetWidth / 2 - W / 2;
    // it arrives when its landing spot is 42% of the way down the screen
    dist = Math.max(200, yEnd - H * 0.42);
    sway = W * (env.small ? 0.26 : 0.3);
  };

  /** Where the badge is, p of the way along its trip (0 = on the hero, 1 = landed). */
  const pose = (p: number) => {
    // down the page, weaving from side to side, the weave dying out as it nears home
    const weave = Math.sin(p * Math.PI * 2.6) * sway * (1 - smooth(0.7, 1, p));
    // tumbling as it goes, then settling face-on with a slight lean
    const settle = smooth(0.82, 1, p);
    return {
      x: lerp(0, xEnd, smooth(0.72, 1, p)) + weave,
      // how far below its starting place on the page
      y: (yEnd - y0) * smooth(0, 1, p),
      s: lerp(1, endScale, smooth(0.55, 1, p)),
      ry: lerp(p * 1010, 1080, settle),
      rx: lerp(18 + Math.sin(p * 9) * 34, 10, settle),
      rz: lerp(-12 + p * -150, -8, settle),
      shade: 0.22 * (1 - settle * 0.4),
    };
  };
  const move = (x: number, y: number, s: number) => `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(3)})`;
  const turnTo = (q: { rz: number; rx: number; ry: number }) => `rotateZ(${q.rz.toFixed(2)}deg) rotateX(${q.rx.toFixed(2)}deg) rotateY(${q.ry.toFixed(2)}deg)`;

  /** set it by hand at p (computers, and phones too old for the scroll engine to drive it) */
  let lastP = -1;
  const place = (p: number) => {
    if (p === lastP) return;
    lastP = p;
    const q = pose(p);
    host.style.transform = move(q.x, q.y, q.s);
    spin.style.transform = turnTo(q);
    shadow.style.opacity = String(q.shade);
  };

  measure();
  place(0);

  /** it lands with a soft wooden tok, once a visit */
  let landed = false;
  const landing = (p: number, down: boolean) => {
    if (!landed && p > 0.985 && down) {
      landed = true;
      play('land');
    }
  };

  /** run fn when the layout changes: after the page re-measures itself, and when a phone is turned */
  const onRelayout = (fn: () => void) => {
    ScrollTrigger.addEventListener('refresh', fn);
    let w = window.innerWidth;
    let timer = 0;
    const later = () => {
      // (a phone's address bar sliding away changes only the height: that is not a new layout)
      if (window.innerWidth === w) return;
      w = window.innerWidth;
      window.clearTimeout(timer);
      timer = window.setTimeout(fn, 280);
    };
    window.addEventListener('resize', later);
    window.addEventListener('orientationchange', () => window.setTimeout(later, 120));
  };

  const force = import.meta.env.DEV ? new URLSearchParams(location.search).get('badge') : null;
  const engine = force !== 'js' && typeof CSS !== 'undefined' && CSS.supports('animation-timeline: scroll()');

  if (env.reduced) {
    // no travel: it simply waits at its landing spot
    place(1);
    window.addEventListener('resize', () => {
      measure();
      lastP = -1;
      place(1);
    });
  } else if (!env.touch && force !== 'css') {
    // with a mouse the page's scroll is eased by script, so script places the badge too
    ScrollTrigger.create({
      trigger: document.documentElement,
      start: 0,
      end: () => dist,
      // a touch of catch-up makes the tumble feel weighted
      scrub: 0.5,
      invalidateOnRefresh: true,
      onRefresh: (self) => {
        measure();
        lastP = -1;
        place(self.progress);
      },
      onUpdate: (self) => {
        place(self.progress);
        landing(self.progress, self.direction > 0);
      },
    });
  } else if (engine) {
    /*
     * Phones. A finger's scroll is drawn by the browser's scroll engine, on its own thread;
     * script only hears where the page is a frame or two later. Anything script moves during
     * a scroll therefore trails the page, and jumps to catch up on a fast flick — worst at the
     * start of the trip, where the badge must keep pace with the page exactly.
     *
     * So here script does not move the badge at all. Its whole route is written out once as
     * keyframes and tied to the scroll position itself (a scroll-driven animation): the same
     * engine that scrolls the page moves and turns the badge, in the same frame, at any speed.
     */
    const sheet = document.createElement('style');
    document.head.appendChild(sheet);
    const STEPS = 96;
    const write = () => {
      let go = '';
      let turn = '';
      let shade = '';
      for (let i = 0; i <= STEPS; i++) {
        const q = pose(i / STEPS);
        const at = `${((i / STEPS) * 100).toFixed(3)}%`;
        go += `${at}{transform:${move(q.x, q.y, q.s)}}`;
        turn += `${at}{transform:${turnTo(q)}}`;
        shade += `${at}{opacity:${q.shade.toFixed(3)}}`;
      }
      sheet.textContent =
        `@keyframes ng-badge-go{${go}}@keyframes ng-badge-turn{${turn}}@keyframes ng-badge-shade{${shade}}` +
        `.badge.is-driven,.badge.is-driven .badge__spin,.badge.is-driven .badge__shadow{` +
        `animation-duration:auto;animation-timing-function:linear;animation-fill-mode:both;` +
        `animation-timeline:scroll(root block);animation-range:0px ${Math.round(dist)}px}` +
        `.badge.is-driven{animation-name:ng-badge-go}` +
        `.badge.is-driven .badge__spin{animation-name:ng-badge-turn}` +
        `.badge.is-driven .badge__shadow{animation-name:ng-badge-shade}`;
    };
    host.style.transform = '';
    spin.style.transform = '';
    shadow.style.opacity = '';
    write();
    host.classList.add('is-driven');
    const again = () => {
      measure();
      write();
    };
    onRelayout(again);
    // the landing sound only needs to know roughly when; it moves nothing
    let prev = window.scrollY;
    window.addEventListener(
      'scroll',
      () => {
        const s = window.scrollY;
        landing(s / dist, s > prev);
        prev = s;
      },
      { passive: true },
    );
  } else {
    /*
     * Phones whose browser cannot tie an animation to the scroll (iPhones before iOS 26).
     * Script has to place the badge, and script is always a little behind the finger, so the
     * aim is for that never to show as a jump. Standing still (on the hero, or landed) the
     * badge is simply part of the page. While it travels it floats on the screen and glides
     * toward where it should be: a hard flick makes it sweep across smoothly, never jump.
     */
    let floating = false;
    let ox = 0;
    let oy = 0;
    let turn = 0;
    const again = () => {
      measure();
      lastP = -1;
    };
    onRelayout(again);
    const frame = (_t: number, deltaMs: number) => {
      const scroll = window.scrollY;
      const p = clamp(scroll / dist);
      const travelling = p > 0 && p < 1;
      const q = pose(p);
      if (!floating) {
        if (!travelling) {
          // part of the page: the browser scrolls it, nothing to do unless something changed
          if (p !== lastP) {
            place(p);
            ox = q.x;
            oy = q.y;
            turn = p;
          }
          return;
        }
        // lift off: from exactly where it is on the screen right now
        floating = true;
        host.style.position = 'fixed';
        oy -= scroll;
      }
      const k = 1 - Math.exp(-Math.min(0.05, deltaMs / 1000) * 13);
      const tx = q.x;
      const ty = q.y - scroll;
      ox += (tx - ox) * k;
      oy += (ty - oy) * k;
      const was = turn;
      turn += (p - turn) * k;
      if (!travelling) {
        // set it back down into the page once it has arrived (or both it and its place are out of sight)
        const H = window.innerHeight;
        const out = (y: number) => y0 + y < -size || y0 + y > H + size;
        if ((Math.abs(tx - ox) < 0.6 && Math.abs(ty - oy) < 0.6) || (out(ty) && out(oy))) {
          floating = false;
          host.style.position = '';
          lastP = -1;
          place(p);
          ox = q.x;
          oy = q.y;
          turn = p;
          return;
        }
      }
      const t = pose(turn);
      host.style.transform = move(ox, oy, t.s);
      spin.style.transform = turnTo(t);
      shadow.style.opacity = String(t.shade);
      lastP = -1;
      landing(turn, turn > was);
    };
    gsap.ticker.add(frame);
    // development only: step frames by hand where the preview pane doesn't animate
    if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__ngBadge = { frame };
  }

  gsap.set(inner, { opacity: 0 });
  return {
    /** drop into place once the loader has gone */
    enter() {
      if (env.reduced) return void gsap.set(inner, { opacity: 1 });
      gsap.fromTo(inner, { opacity: 0, y: -260, rotation: -200, scale: 0.4 }, { opacity: 1, y: 0, rotation: 0, scale: 1, duration: 1.25, ease: 'back.out(1.25)', delay: 0.35 });
    },
  };
}
