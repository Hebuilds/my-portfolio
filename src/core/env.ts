/** Device capability → quality tier. Everything heavy reads from here. */

export type Tier = 'high' | 'medium' | 'low';

const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const coarse = window.matchMedia('(pointer: coarse)').matches;
const cores = navigator.hardwareConcurrency || 4;
const small = Math.min(window.innerWidth, window.innerHeight) < 600;

function pickTier(): Tier {
  if (coarse && small) return 'low';
  if (coarse || cores <= 4) return 'medium';
  return 'high';
}

export const env = {
  tier: pickTier() as Tier,
  reduced: mqReduce.matches,
  touch: coarse,
  /** device pixel ratio cap, lowered at runtime if frames run long */
  get dprCap(): number {
    // phones pay for every pixel several times over (pictures, page, water pass): 1.25 is the sweet spot there
    return this.tier === 'high' ? 1.5 : 1.25;
  },
  /** the 3D wordmark is drawn at full sharpness whatever the rest of the page is doing */
  get heroDpr(): number {
    return Math.min(window.devicePixelRatio || 1, 2);
  },
  get dpr(): number {
    return Math.min(window.devicePixelRatio || 1, this.dprCap) * this.dprScale;
  },
  dprScale: 1,
  /** loose pieces around the hero wordmark (the letters themselves are always complete) */
  get satellites(): number {
    return this.tier === 'high' ? 9 : this.tier === 'medium' ? 7 : 4;
  },
  get simRes(): number {
    return this.tier === 'high' ? 192 : this.tier === 'medium' ? 128 : 72;
  },
  /** pressure-solver passes for the water: the biggest per-frame cost of the simulation */
  get fluidIters(): number {
    return this.tier === 'high' ? 12 : this.tier === 'medium' ? 8 : 5;
  },
  /** phones use the cheaper material model (no clearcoat layer) */
  get lite(): boolean {
    return this.tier === 'low';
  },
  get msaa(): number {
    // phones draw a single small 3D picture now, so they can afford smooth edges on it
    return this.tier === 'high' ? 4 : 2;
  },
  /** the visitor asked the browser to save data: no 3D download at all */
  saveData: !!(navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData,
};

mqReduce.addEventListener('change', (e) => {
  env.reduced = e.matches;
});

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** frame-rate independent damping */
export const damp = (a: number, b: number, lambda: number, dt: number) =>
  lerp(a, b, 1 - Math.exp(-lambda * dt));
