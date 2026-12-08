import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { env, lerp, pageLeft, pageTop, smooth } from '../core/env';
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
 * On a phone the finger's scroll runs on its own thread, ahead of any script, so a badge
 * moved down the page from script would judder on a fast flick. There, while it travels,
 * it floats in a layer fixed to the screen (where it barely moves, because it travels down
 * with the page), and its progress glides toward the scroll every frame rather than
 * jumping with each scroll event. Before and after the trip it is part of the page again.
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

  /**
   * p: how far along the trip; scroll: the page scroll, used only while it floats (phones);
   * turn: how far along the tumble (phones let the spin glide behind the scroll)
   */
  let lastP = -1;
  let lastY = NaN;
  let floating = false;
  const place = (p: number, scroll = 0, turn = p) => {
    const float = env.touch && p > 0 && p < 1;
    const e = smooth(0, 1, p);
    // down the page, weaving from side to side, the weave dying out as it nears home
    const weave = Math.sin(p * Math.PI * 2.6) * sway * (1 - smooth(0.7, 1, p));
    const x = lerp(0, xEnd, smooth(0.72, 1, p)) + weave;
    // while it floats it is placed on the screen, so the page's own scroll is taken off
    const y = (yEnd - y0) * e - (float ? scroll : 0);
    if (turn === lastP && y === lastY && float === floating) return;
    if (float !== floating) {
      floating = float;
      host.style.position = float ? 'fixed' : '';
    }
    lastY = y;
    const s = lerp(1, endScale, smooth(0.55, 1, p));
    // one transform, written by hand: move first, then shrink in place
    host.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(3)})`;
    if (turn === lastP) return;
    lastP = turn;
    // tumbling as it goes, then settling face-on with a slight lean
    const settle = smooth(0.82, 1, turn);
    const ry = lerp(turn * 1010, 1080, settle);
    const rx = lerp(18 + Math.sin(turn * 9) * 34, 10, settle);
    const rz = lerp(-12 + turn * -150, -8, settle);
    spin.style.transform = `rotateZ(${rz.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    shadow.style.opacity = String(0.22 * (1 - settle * 0.4));
  };
  const reset = () => {
    lastP = -1;
    lastY = NaN;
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
  if (env.reduced) {
    // no travel: it simply waits at its landing spot
    place(1);
    window.addEventListener('resize', () => {
      measure();
      reset();
      place(1);
    });
  } else if (!env.touch) {
    ScrollTrigger.create({
      trigger: document.documentElement,
      start: 0,
      end: () => dist,
      // a touch of catch-up makes the tumble feel weighted
      scrub: 0.5,
      invalidateOnRefresh: true,
      onRefresh: (self) => {
        measure();
        reset();
        place(self.progress);
      },
      onUpdate: (self) => {
        place(self.progress);
        landing(self.progress, self.direction > 0);
      },
    });
  } else {
    // phones: every frame the floating badge is placed exactly for the scroll the screen shows
    // (it travels with the page, so on screen it barely moves and nothing can lag), while its
    // spin glides toward the scroll, so a fast flick is a quick, smooth tumble instead of jumps
    let shown = 0;
    ScrollTrigger.addEventListener('refresh', () => {
      measure();
      reset();
    });
    window.addEventListener('orientationchange', () => window.setTimeout(() => (measure(), reset()), 300));
    const frame = (_t: number, deltaMs: number) => {
      const scroll = window.scrollY;
      const target = Math.min(1, Math.max(0, scroll / dist));
      const dt = Math.min(0.05, deltaMs / 1000);
      const before = shown;
      shown += (target - shown) * (1 - Math.exp(-dt * 11));
      if (Math.abs(target - shown) < 0.0004) shown = target;
      // far past the landing spot with nothing left to do: no work at all
      if (shown === 1 && before === 1 && !floating && scroll > dist + window.innerHeight * 2) return;
      place(target, scroll, shown);
      landing(target, shown > before);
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
