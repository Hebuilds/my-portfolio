import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { env } from '../core/env';
import { Hero } from '../scenes/hero';
import { Loop } from '../scenes/loop';
import { GridLine } from '../scenes/gridline';
import { Tiles } from '../scenes/tiles';
import { Stage } from './stage';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;

/**
 * Everything WebGL. This module (and three.js with it) is downloaded after the
 * page is already readable and usable; it returns the per-frame draw call.
 */
export async function boot(progress: (p: number) => void = () => {}): Promise<{ frame: (time: number, dt: number) => void; start: () => void }> {
  performance.mark('ng:gl-start');
  const stage = new Stage($<HTMLCanvasElement>('#gl'));
  progress(0.15);

  // ---- hero: the wordmark ----
  const hero = new Hero(stage, $('[data-gl="hero"]'));
  ScrollTrigger.create({
    trigger: '.hero__frame',
    start: 'top 20%',
    end: 'bottom top',
    onUpdate: (self) => (hero.scroll = self.progress),
  });

  // ---- the ring, free to leave the hero (not on phones: one 3D scene is their budget) ----
  let loop: Loop | null = null;
  if (!env.lite) {
    // makes room for the ring beside the request form
    document.documentElement.classList.add('ring-on');
    loop = new Loop(stage, hero);
    stage.onLate((t, dt) => loop!.update(t, dt));
  }

  // ---- pictures ----
  const tiles = new Tiles(stage);
  tiles.bindThumbs([...document.querySelectorAll<HTMLElement>('[data-gl="tile"]')]);
  const banner = tiles.bindBanner($('[data-gl="banner"]'));
  const lime = [banner, tiles.bindPanel($('[data-gl="panel"]'))];
  if (loop) loop.surfaces = lime.filter((v) => v !== null);

  // ---- the Noirgrid line: in from the right, along the grid, down to the send button ----
  const line = new GridLine(stage);

  performance.mark('ng:gl-built');
  progress(0.4);
  await Promise.all([hero.warm(), loop?.warm()]);
  performance.mark('ng:gl-compiled');
  progress(0.85);

  const frame = (time: number, dt: number) => {
    line.update(dt);
    stage.render(time, dt);
  };

  // draw once before the CSS placeholders step aside, so nothing flashes
  if (env.reduced) hero.settle(6);
  frame(performance.now() / 1000, 1 / 60);
  document.documentElement.classList.add('gl-on');
  performance.mark('ng:gl-on');
  ScrollTrigger.refresh();

  if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__ng = { hero, loop, stage };
  progress(1);
  return { frame, start: () => hero.start() };
}
