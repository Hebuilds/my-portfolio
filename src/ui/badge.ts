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
 * On a computer it starts on the edge of the hero and, as you scroll, tumbles down across
 * the desk and comes to rest beside the work. On a phone it stays on the hero's edge and
 * scrolls with the page like anything else, turning once as you leave the hero: moving a
 * 3D object down the page from script always trails a finger's native scroll.
 */
export function initBadge(): { enter: () => void } | null {
  const host = document.querySelector<HTMLElement>('[data-badge]');
  const hero = document.querySelector<HTMLElement>('.hero');
  const land = document.querySelector<HTMLElement>('[data-badge-land]');
  if (!host || !hero || !land) return null;

  // phones: fewer, wider rim panels (16 instead of 40) — the same look for far less work
  const still = env.touch;
  const PANELS = still ? 16 : 40;
  host.style.setProperty('--step', `${360 / PANELS}deg`);
  host.style.setProperty('--pw', String(((Math.PI * 0.994) / PANELS) * 1.06));
  if (still) document.documentElement.classList.add('badge-still');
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
  const measure = () => {
    const size = host.offsetWidth;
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
    // on a phone it only turns while the hero scrolls away
    if (still) dist = Math.max(200, pageTop(hero) + hero.offsetHeight);
    sway = W * (env.small ? 0.26 : 0.3);
  };

  let last = -1;
  const place = (p: number) => {
    if (p === last) return;
    last = p;
    if (still) {
      // one and a half turns, ending face-on with a slight lean; no travel, no tumbling
      const e = smooth(0, 1, p);
      spin.style.transform = `rotateZ(${(-8 * e).toFixed(2)}deg) rotateX(${(10 * e).toFixed(2)}deg) rotateY(${(e * 540).toFixed(1)}deg)`;
      return;
    }
    const e = smooth(0, 1, p);
    // down the page, weaving from side to side, the weave dying out as it nears home
    const weave = Math.sin(p * Math.PI * 2.6) * sway * (1 - smooth(0.7, 1, p));
    const x = lerp(0, xEnd, smooth(0.72, 1, p)) + weave;
    const y = (yEnd - y0) * e;
    const s = lerp(1, endScale, smooth(0.55, 1, p));
    // one transform, written by hand: move first, then shrink in place
    host.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(3)})`;
    // tumbling as it goes, then settling face-on with a slight lean
    const settle = smooth(0.82, 1, p);
    const ry = lerp(p * 1010, 1080, settle);
    const rx = lerp(18 + Math.sin(p * 9) * 34, 10, settle);
    const rz = lerp(-12 + p * -150, -8, settle);
    spin.style.transform = `rotateZ(${rz.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    shadow.style.opacity = String(0.22 * (1 - settle * 0.4));
  };

  measure();
  place(0);

  /** it lands with a soft wooden tok, once a visit */
  let landed = false;
  if (!env.reduced) {
    ScrollTrigger.create({
      trigger: document.documentElement,
      start: 0,
      end: () => dist,
      // a touch of catch-up makes the tumble feel weighted; phones follow the finger exactly
      scrub: env.touch ? true : 0.5,
      invalidateOnRefresh: true,
      onRefresh: (self) => {
        measure();
        last = -1;
        place(self.progress);
      },
      onUpdate: (self) => {
        place(self.progress);
        if (!still && !landed && self.progress > 0.985 && self.direction > 0) {
          landed = true;
          play('land');
        }
      },
    });
  } else {
    // no travel: it simply waits at its landing spot
    place(1);
    window.addEventListener('resize', () => {
      measure();
      last = -1;
      place(1);
    });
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
