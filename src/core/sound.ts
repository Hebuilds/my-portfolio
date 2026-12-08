import { clamp, env } from './env';

/**
 * Phone speakers are tiny: almost nothing below ~500 Hz comes out of them, and these sounds
 * are soft. On a phone every tone is lifted an octave while it sits in that low range, and the
 * whole mix plays louder (the limiter still keeps a burst from getting harsh).
 */
const PHONE = env.touch;

/*
 * The site's sounds. None of them is a file: each is drawn in the browser (Web Audio) from
 * a few soft tones and a little filtered noise, one "paper and wood" family, so nothing is
 * downloaded and nothing waits. The audio engine only starts on the visitor's first click,
 * tap or key (browsers allow no sound before that anyway), naps after a quiet spell and when
 * the tab is hidden, and a button in the corner turns it all off.
 */

export type SoundName =
  | 'tick'
  | 'press'
  | 'open'
  | 'shut'
  | 'bubble'
  | 'chime'
  | 'bump'
  | 'throw'
  | 'hop'
  | 'swish'
  | 'pick'
  | 'sent'
  | 'hmm'
  | 'copied'
  | 'land'
  | 'on'
  | 'off';

export interface SoundOpts {
  /** 0..1, how hard (a sticker's hit, a shake) */
  s?: number;
  /** 0..1, how big: bigger sounds lower */
  size?: number;
  /** -1 (left speaker) .. 1 (right) */
  pan?: number;
  /** 1 or -1: which way the thing moves */
  dir?: number;
  /** a step on the five-note scale */
  note?: number;
}

interface Kit {
  ctx: BaseAudioContext;
  out: AudioNode;
  echo: AudioNode;
  noise: AudioBuffer;
}
type Voice = (k: Kit, t: number, o: SoundOpts) => void;

/* ---------- the building blocks ---------- */

/** a little random pitch, so a sound never repeats exactly */
const jit = (r = 0.06) => 1 + (Math.random() - 0.5) * r;
/** a calm five-note scale */
const STEPS = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];
const scale = (base: number, n: number) => base * STEPS[((n % 5) + 5) % 5] * 2 ** Math.floor(n / 5);

function shape(p: AudioParam, s: number, peak: number, a: number, d: number) {
  // silent until it starts: a gain begins at 1, and one sample of that is an audible click
  p.value = 0;
  p.setValueAtTime(0.0001, s);
  p.exponentialRampToValueAtTime(peak, s + a);
  p.exponentialRampToValueAtTime(0.0001, s + a + d);
}

function route(k: Kit, node: AudioNode, s: number, len: number, pan?: number, panTo?: number, echo?: boolean) {
  let last = node;
  if (pan !== undefined) {
    const p = k.ctx.createStereoPanner();
    p.pan.setValueAtTime(clamp(pan, -1, 1), s);
    if (panTo !== undefined) p.pan.linearRampToValueAtTime(clamp(panTo, -1, 1), s + len);
    last = last.connect(p);
  }
  last.connect(k.out);
  if (echo) last.connect(k.echo);
}

interface Tone {
  f: number;
  to?: number;
  glide?: number;
  type?: OscillatorType;
  peak: number;
  a?: number;
  d: number;
  at?: number;
  pan?: number;
  echo?: boolean;
}
function tone(k: Kit, t: number, o: Tone) {
  const s = t + (o.at ?? 0);
  const a = o.a ?? 0.003;
  const osc = k.ctx.createOscillator();
  osc.type = o.type ?? 'sine';
  const lift = PHONE && o.f < 520 ? 2 : 1;
  osc.frequency.setValueAtTime(o.f * lift, s);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to * lift, s + (o.glide ?? o.d));
  const g = k.ctx.createGain();
  shape(g.gain, s, o.peak, a, o.d);
  osc.connect(g);
  route(k, g, s, a + o.d, o.pan, undefined, o.echo);
  osc.start(s);
  osc.stop(s + a + o.d + 0.03);
}

interface Hiss {
  type: BiquadFilterType;
  f: number;
  to?: number;
  q?: number;
  peak: number;
  a?: number;
  d: number;
  at?: number;
  pan?: number;
  panTo?: number;
  echo?: boolean;
  /** flick the sound on and off this many times a second, slowing down: a page riffling */
  flutter?: number;
}
function hiss(k: Kit, t: number, o: Hiss) {
  const { ctx } = k;
  const s = t + (o.at ?? 0);
  const a = o.a ?? 0.003;
  const len = a + o.d;
  const src = ctx.createBufferSource();
  src.buffer = k.noise;
  const fl = ctx.createBiquadFilter();
  fl.type = o.type;
  fl.Q.value = o.q ?? 1;
  fl.frequency.setValueAtTime(o.f, s);
  if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, s + len);
  const g = ctx.createGain();
  shape(g.gain, s, o.peak, a, o.d);
  src.connect(fl).connect(g);
  let last: AudioNode = g;
  if (o.flutter) {
    const m = ctx.createGain();
    m.gain.value = 0.55;
    const lfo = ctx.createOscillator();
    lfo.type = 'square';
    lfo.frequency.setValueAtTime(o.flutter, s);
    lfo.frequency.linearRampToValueAtTime(o.flutter * 0.45, s + len);
    const depth = ctx.createGain();
    depth.gain.value = 0.45;
    lfo.connect(depth).connect(m.gain);
    last = g.connect(m);
    lfo.start(s);
    lfo.stop(s + len + 0.03);
  }
  route(k, last, s, len, o.pan, o.panTo, o.echo);
  src.start(s, Math.random() * Math.max(0, k.noise.duration - len - 0.05));
  src.stop(s + len + 0.03);
}

/** a soft glass note */
const bell = (k: Kit, t: number, f: number, at: number, peak = 0.055) => {
  tone(k, t, { at, f, peak, a: 0.004, d: 0.9, echo: true });
  tone(k, t, { at, f: f * 2.76, peak: peak * 0.22, a: 0.002, d: 0.28, echo: true });
};

/* ---------- the sounds ---------- */

const voices: Record<SoundName, Voice> = {
  // a pencil tapping the desk; buttons in a row each take the next note
  tick: (k, t, o) => {
    tone(k, t, { f: scale(880, (o.note ?? 0) % 7) * jit(0.04), type: 'triangle', peak: 0.045, a: 0.002, d: 0.045 });
    hiss(k, t, { type: 'highpass', f: 4000, peak: 0.016, a: 0.001, d: 0.012 });
  },
  // a good keyboard key
  press: (k, t) => {
    tone(k, t, { f: 520 * jit(), to: 180, glide: 0.06, peak: 0.1, a: 0.002, d: 0.09 });
    hiss(k, t, { type: 'bandpass', f: 2600, q: 1.2, peak: 0.04, a: 0.001, d: 0.018 });
  },
  // a page flipping open, landing softly
  open: (k, t) => {
    hiss(k, t, { type: 'bandpass', f: 900, to: 3800, q: 0.8, peak: 0.12, a: 0.13, d: 0.24, flutter: 30, pan: -0.25, panTo: 0.25, echo: true });
    tone(k, t, { at: 0.3, f: 160, to: 90, glide: 0.08, peak: 0.1, a: 0.004, d: 0.13 });
    hiss(k, t, { at: 0.3, type: 'lowpass', f: 1100, peak: 0.06, a: 0.002, d: 0.05 });
  },
  // a book shutting: a short swish, a soft low thump
  shut: (k, t) => {
    hiss(k, t, { type: 'bandpass', f: 2600, to: 650, q: 0.9, peak: 0.085, a: 0.05, d: 0.11 });
    tone(k, t, { at: 0.12, f: 125, to: 52, glide: 0.12, peak: 0.13, a: 0.003, d: 0.2 });
    hiss(k, t, { at: 0.12, type: 'lowpass', f: 700, peak: 0.07, a: 0.002, d: 0.06 });
  },
  // a water drop
  bubble: (k, t) => tone(k, t, { f: 360 * jit(), to: 1150, glide: 0.075, peak: 0.075, a: 0.004, d: 0.11, echo: true }),
  // two soft glass notes, rising
  chime: (k, t) => {
    bell(k, t, 880, 0);
    bell(k, t, 1318.5, 0.09);
  },
  // a cardboard sticker knocking into something: bigger is lower, harder is louder
  bump: (k, t, o) => {
    const s = clamp(o.s ?? 0.5);
    const size = clamp(o.size ?? 0.5);
    const f = (240 - 110 * size) * jit(0.08);
    const peak = 0.015 + 0.15 * s ** 1.4;
    tone(k, t, { f: f * 1.6, to: f, glide: 0.035, peak, a: 0.002, d: 0.07 + 0.06 * size, pan: o.pan });
    hiss(k, t, { type: 'bandpass', f: 1500 * jit(0.2), q: 1.4, peak: peak * 0.55, a: 0.001, d: 0.02, pan: o.pan });
  },
  // the stickers thrown up the footer
  throw: (k, t, o) => hiss(k, t, { type: 'bandpass', f: 500, to: 2600, q: 0.7, peak: 0.07 + 0.05 * clamp(o.s ?? 0.6), a: 0.12, d: 0.26 }),
  // a nudged sticker jumping
  hop: (k, t, o) => tone(k, t, { f: 300 * jit(), to: 620, glide: 0.08, type: 'triangle', peak: 0.06, a: 0.004, d: 0.13, pan: o.pan }),
  // air moving the way the slide goes
  swish: (k, t, o) => {
    const dir = o.dir ?? 1;
    hiss(k, t, { type: 'bandpass', f: 1300, to: 4200, q: 0.7, peak: 0.11, a: 0.09, d: 0.19, pan: -0.7 * dir, panTo: 0.7 * dir });
  },
  // a choice clicking in, a step higher for each option
  pick: (k, t, o) => {
    const f = scale(587.33, o.note ?? 0) * jit(0.02);
    tone(k, t, { f, type: 'triangle', peak: 0.07, a: 0.002, d: 0.14 });
    tone(k, t, { f: f * 2, peak: 0.02, a: 0.002, d: 0.06 });
    hiss(k, t, { type: 'highpass', f: 3500, peak: 0.02, a: 0.001, d: 0.01 });
  },
  // a paper plane, then three notes up
  sent: (k, t) => {
    hiss(k, t, { type: 'bandpass', f: 700, to: 5200, q: 0.8, peak: 0.065, a: 0.18, d: 0.26, pan: -0.4, panTo: 0.5 });
    bell(k, t, 880, 0.26);
    bell(k, t, 1318.5, 0.35);
    bell(k, t, 1760, 0.44, 0.04);
  },
  // something is missing: two gentle low bops, never a buzzer
  hmm: (k, t) => {
    tone(k, t, { f: 233, to: 220, peak: 0.09, a: 0.004, d: 0.1 });
    tone(k, t, { at: 0.13, f: 220, to: 196, peak: 0.08, a: 0.004, d: 0.13 });
  },
  // a tiny "sn-ick"
  copied: (k, t) => {
    hiss(k, t, { type: 'highpass', f: 5000, peak: 0.05, a: 0.001, d: 0.015 });
    tone(k, t, { at: 0.008, f: 2350, type: 'triangle', peak: 0.042, a: 0.001, d: 0.03 });
    hiss(k, t, { at: 0.055, type: 'highpass', f: 6000, peak: 0.028, a: 0.001, d: 0.01 });
    tone(k, t, { at: 0.06, f: 3100, type: 'triangle', peak: 0.025, a: 0.001, d: 0.025 });
  },
  // the N badge settling: one wooden tok
  land: (k, t) => {
    tone(k, t, { f: 340, to: 210, glide: 0.03, peak: 0.11, a: 0.002, d: 0.12, echo: true });
    tone(k, t, { f: 1020, type: 'triangle', peak: 0.018, a: 0.001, d: 0.03 });
    hiss(k, t, { type: 'bandpass', f: 1900, q: 1.3, peak: 0.04, a: 0.001, d: 0.012 });
  },
  on: (k, t) => {
    tone(k, t, { f: 660, peak: 0.07, a: 0.003, d: 0.08 });
    tone(k, t, { at: 0.08, f: 990, peak: 0.07, a: 0.003, d: 0.12 });
  },
  off: (k, t) => {
    tone(k, t, { f: 660, peak: 0.07, a: 0.003, d: 0.08 });
    tone(k, t, { at: 0.08, f: 440, peak: 0.06, a: 0.003, d: 0.12 });
  },
};

/** shortest time between two of the same sound, in ms: a pile-up never turns into noise */
const GAP: Partial<Record<SoundName, number>> = { tick: 40, press: 40, bump: 35, pick: 40, hop: 60, swish: 120, throw: 280 };

/* ---------- the engine ---------- */

/** a small room, made of decaying noise: a light echo for the bells and the page */
function room(ctx: BaseAudioContext) {
  const len = (ctx.sampleRate * 0.8) | 0;
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let y = 0;
    for (let i = 0; i < len; i++) {
      y = y * 0.55 + (Math.random() * 2 - 1) * 0.45;
      d[i] = y * (1 - i / len) ** 3;
    }
  }
  return ir;
}

function build(ctx: BaseAudioContext): Kit {
  // a gentle limiter, so a burst of stickers never gets loud
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.knee.value = 10;
  comp.ratio.value = 4;
  comp.attack.value = 0.002;
  comp.release.value = 0.12;
  const master = ctx.createGain();
  master.gain.value = PHONE ? 2.2 : 0.8;
  comp.connect(master).connect(ctx.destination);
  // the echo is made a moment later, off the click's path; sounds sent to it before then are just dry
  const echo = ctx.createGain();
  const wire = () => {
    const conv = ctx.createConvolver();
    conv.buffer = room(ctx);
    const wet = ctx.createGain();
    wet.gain.value = 0.22;
    echo.connect(conv).connect(wet).connect(comp);
  };
  if (ctx instanceof OfflineAudioContext) wire();
  else window.setTimeout(wire, 150);
  const noise = ctx.createBuffer(1, ctx.sampleRate | 0, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return { ctx, out: comp, echo, noise };
}

type Activation = { isActive: boolean; hasBeenActive: boolean };
const activation = () => (navigator as unknown as { userActivation?: Activation }).userActivation;

const KEY = 'ng-sound';
let on = true;
let real: Kit | null = null;
/** when a click last asked the sleeping engine to wake */
let waking = -1e9;
/** when a sound (not a click) last tried to wake it */
let nudged = -1e9;
let napTimer = 0;
const last: Partial<Record<SoundName, number>> = {};
let recent: number[] = [];
let toggle: HTMLButtonElement | null = null;
let liveTimer = 0;
let booting = false;
/** a sound asked for while the engine was starting: it plays if the start was quick */
let pending: { name: SoundName; o: SoundOpts; at: number } | null = null;
const stats = { startMs: 0, played: [] as string[] };

const live = () => real?.ctx as AudioContext | undefined;

/**
 * Start the engine once the first click is over and drawn, in the next quiet moment: opening
 * the speakers usually takes a browser ~30 ms, but up to ~0.4 s when the computer's audio was
 * asleep, and no click or animation may wait for that. (Safari has no idle callback; its short
 * timer still counts as part of the click, which Safari needs to allow sound.)
 */
function boot() {
  if (real || booting || !on) return;
  booting = true;
  const go = () => {
    booting = false;
    start();
    const p = pending;
    pending = null;
    if (p && performance.now() - p.at < 300) play(p.name, p.o);
  };
  if ((window as { requestIdleCallback?: unknown }).requestIdleCallback)
    // after the next frame is painted, then when the page is idle
    requestAnimationFrame(() => window.setTimeout(() => window.requestIdleCallback(go, { timeout: 800 }), 0));
  else window.setTimeout(go, 30);
}

/** Start the engine, or wake it from a nap. Only works inside (or just after) a click, tap or key. */
function start() {
  if (!on || !window.AudioContext) return;
  if (!real) {
    // iPhone: follow the silent switch, and play over the visitor's own music without stopping it
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (session)
      try {
        session.type = 'ambient';
      } catch {
        /* older Safari */
      }
    const t0 = performance.now();
    real = build(new AudioContext({ latencyHint: 'interactive' }));
    stats.startMs = performance.now() - t0;
    // iPhone: one silent sample played inside the tap unlocks the speaker for the whole visit
    try {
      const c = real.ctx as AudioContext;
      const src = c.createBufferSource();
      src.buffer = c.createBuffer(1, 1, c.sampleRate);
      src.connect(c.destination);
      src.start(0);
    } catch {
      /* nothing to unlock */
    }
  }
  const ctx = live()!;
  if (ctx.state !== 'running') {
    waking = performance.now();
    ctx.resume().catch(() => {});
  }
}

/** after a quiet spell, let the engine sleep: a phone's audio hardware can rest */
function nap(ms = 15000) {
  window.clearTimeout(napTimer);
  napTimer = window.setTimeout(() => {
    const ctx = live();
    if (ctx?.state === 'running') ctx.suspend().catch(() => {});
  }, ms);
}

/** Play a sound. Does nothing until the visitor's first click, or when sound is off. */
export function play(name: SoundName, o: SoundOpts = {}) {
  const ctx = live();
  if (!on) return;
  if (!real || !ctx) {
    if (booting) pending = { name, o, at: performance.now() };
    return;
  }
  const now = performance.now();
  if (now - (last[name] ?? -1e9) < (GAP[name] ?? 50)) return;
  recent = recent.filter((x) => now - x < 250);
  if (recent.length >= 8) return;
  // (a click that is waking the engine right now: schedule as normal, it plays the moment it wakes)
  if (ctx.state !== 'running' && now - waking > 400) {
    // asleep after a quiet spell: wake it, and play this one only if it wakes straight away,
    // so a sound can never turn up late
    if (now - nudged > 400 && activation()?.hasBeenActive !== false) {
      nudged = now;
      ctx.resume().then(
        () => performance.now() - now < 150 && play(name, o),
        () => {},
      );
    }
    return;
  }
  last[name] = now;
  recent.push(now);
  voices[name](real, ctx.currentTime + 0.005, o);
  if (import.meta.env.DEV) stats.played.push(name);
  nap();
  // the bars on the sound button bounce while something plays
  if (toggle) {
    toggle.classList.add('is-live');
    window.clearTimeout(liveTimer);
    liveTimer = window.setTimeout(() => toggle?.classList.remove('is-live'), 650);
  }
}

/** Everything that can be clicked: what gets a tick on hover and a tock on press. */
const HOT = 'a[href], button, [role="button"], .chip';
/** These make their own sound when used, so the plain tock stays out of the way. */
const OWN = '[data-book], .tab, [data-wa], [data-again], .feat__arrow, .feat__thumb, .chip, [data-copy], [data-send], .snd, [data-shake], [data-sheet-close]';

const hot = (t: EventTarget | null) => (t instanceof Element ? t.closest(HOT) : null);

/** which clickable thing in its row this is, so a row of buttons plays a little scale */
function noteOf(el: Element) {
  const p = el.parentElement;
  if (!p) return 0;
  let n = 0;
  for (const c of p.children) {
    if (c === el) return n;
    if (c.matches(HOT)) n++;
  }
  return 0;
}

/** The engine, the listeners every page shares, and the sound button. */
export function initSound() {
  try {
    on = localStorage.getItem(KEY) !== 'off';
  } catch {
    /* private mode: on */
  }

  // the first click, tap or key starts the engine; later ones wake it from a nap
  const wake = (e: Event) => {
    const ua = activation();
    if (ua && !ua.isActive) return;
    if (real) start();
    // a phone only allows sound when the engine starts inside the tap itself
    else if (PHONE && e.type !== 'pointerdown') start();
    // with a mouse, the engine is built once the press is over, never between button down and up
    else if (e.type !== 'pointerdown') boot();
  };
  for (const ev of ['pointerdown', 'pointerup', 'keydown', 'touchend']) window.addEventListener(ev, wake, { capture: true, passive: true });

  // a hidden tab goes quiet (a moment later, so a chime on the way out still finishes)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') nap(2000);
  });

  // a tick as the mouse arrives on anything clickable; the WhatsApp button bubbles instead
  let over: Element | null = null;
  document.addEventListener(
    'pointerover',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      const el = hot(e.target);
      if (el === over) return;
      over = el;
      if (!el || el.closest('.pit')) return;
      if (el.matches('.fab')) play('bubble');
      else play('tick', { note: noteOf(el) });
    },
    { passive: true },
  );

  // a tock as a mouse button goes down; taps and keys sound on the click itself
  let mouseAt = -1e9;
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      mouseAt = performance.now();
      const el = hot(e.target);
      if (el && !el.matches(OWN)) play('press');
    },
    { passive: true },
  );
  document.addEventListener('click', (e) => {
    const el = hot(e.target);
    if (!el) return;
    if (el.matches('[data-wa], [data-again]')) return play('chime');
    if (el.matches(OWN) || performance.now() - mouseAt < 1500) return;
    play('press');
  });

  // choosing a website type or a budget
  document.addEventListener('change', (e) => {
    const t = e.target as Element | null;
    const chip = t?.closest?.('.chip');
    if (chip) play('pick', { note: noteOf(chip) });
  });

  // ---- the sound button, bottom left: a quiet line, flat when off, a short zigzag when on ----
  // (the shapes also live in base.css, which eases between them; the attribute is for browsers that cannot)
  const FLAT = 'M2 8 L5 8 L8.5 8 L12 8 L15.5 8 L19 8 L22 8';
  const ZIG = 'M2 8 L5 4.5 L8.5 11.5 L12 4.5 L15.5 11.5 L19 4.5 L22 8';
  const btn = document.createElement('button');
  btn.className = 'snd';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Sound');
  btn.innerHTML = `<svg viewBox="0 0 24 16" aria-hidden="true"><path d="${FLAT}"/></svg><span aria-hidden="true"></span>`;
  const line = btn.querySelector('path')!;
  const label = btn.querySelector('span')!;
  const show = () => {
    btn.setAttribute('aria-pressed', String(on));
    line.setAttribute('d', on ? ZIG : FLAT);
    label.textContent = on ? 'Sound on' : 'Sound off';
  };
  // the line is ink while a lime band is behind it, paper over the dark ones
  const lime = document.querySelectorAll('.band--lime');
  if (lime.length) {
    const behind = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) e.isIntersecting ? behind.add(e.target) : behind.delete(e.target);
        btn.classList.toggle('on-lime', behind.size > 0);
      },
      // a thin strip across the screen at the button's height
      { rootMargin: '-91% 0px -5% 0px' },
    );
    lime.forEach((el) => io.observe(el));
  }
  btn.addEventListener('click', () => {
    if (on) {
      play('off');
      on = false;
      nap(500);
    } else {
      on = true;
      if (real) start();
      else boot();
      play('on');
    }
    try {
      localStorage.setItem(KEY, on ? 'on' : 'off');
    } catch {
      /* private mode: kept for this page only */
    }
    show();
  });
  show();
  document.body.appendChild(btn);
  toggle = btn;

  // development only (left out of the live site): the state, and every sound rendered to a file
  if (import.meta.env.DEV)
    (window as unknown as Record<string, unknown>).__ngSound = {
      stats,
      get state() {
        return live()?.state ?? 'none';
      },
      /** render a list of [seconds, sound, options] into a WAV file, returned as base64 */
      async render(cues: Array<[number, SoundName, SoundOpts?]>, seconds: number, rate = 44100) {
        const ctx = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate);
        const k = build(ctx);
        for (const [t, name, o] of cues) voices[name](k, t, o ?? {});
        const buf = await ctx.startRendering();
        const n = buf.length;
        const bytes = new Uint8Array(44 + n * 4);
        const v = new DataView(bytes.buffer);
        const str = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
        str(0, 'RIFF');
        v.setUint32(4, 36 + n * 4, true);
        str(8, 'WAVEfmt ');
        v.setUint32(16, 16, true);
        v.setUint16(20, 1, true);
        v.setUint16(22, 2, true);
        v.setUint32(24, rate, true);
        v.setUint32(28, rate * 4, true);
        v.setUint16(32, 4, true);
        v.setUint16(34, 16, true);
        str(36, 'data');
        v.setUint32(40, n * 4, true);
        const L = buf.getChannelData(0);
        const R = buf.getChannelData(1);
        for (let i = 0; i < n; i++) {
          v.setInt16(44 + i * 4, clamp(L[i], -1, 1) * 32767, true);
          v.setInt16(46 + i * 4, clamp(R[i], -1, 1) * 32767, true);
        }
        let s = '';
        for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        return btoa(s);
      },
    };
}
