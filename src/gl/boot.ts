import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Color } from 'three';
import { env } from '../core/env';
import { onTheme, theme } from '../core/theme';
import { Hero } from '../scenes/hero';
import { Loop } from '../scenes/loop';
import { Ribbon } from '../scenes/ribbon';
import { Tiles } from '../scenes/tiles';
import { Stage } from './stage';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;

const RIBBON = {
  lime: () => (theme.inverted ? '#4F6608' : '#A6D800'),
  quiet: () => (theme.inverted ? '#1F242D' : '#DADDD3'),
};

/**
 * Everything WebGL. This module (and three.js with it) is downloaded after the
 * page is already readable and usable; it returns the per-frame draw call.
 */
export async function boot(): Promise<(time: number, dt: number) => void> {
  performance.mark('ng:gl-start');
  const stage = new Stage($<HTMLCanvasElement>('#gl'));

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
  const lime = [tiles.bindBanner($('[data-gl="banner"]')), tiles.bindPanel($('[data-gl="panel"]'))];
  if (loop) loop.surfaces = lime.filter((v) => v !== null);

  // ---- the lines drawn by scroll ----
  const limeC = new Color(RIBBON.lime());
  const quietC = new Color(RIBBON.quiet());
  onTheme(() => {
    limeC.set(RIBBON.lime());
    quietC.set(RIBBON.quiet());
  });
  const ribbons = [
    new Ribbon(
      stage,
      $('.statement'),
      [
        [-0.06, 0.05],
        [0.09, 0.1],
        [0.25, 0.27],
        [0.33, 0.52],
        [0.27, 0.8],
        [0.12, 0.97],
        [-0.02, 0.88],
        [0.0, 0.66],
        [0.2, 0.58],
        [0.5, 0.74],
        [0.78, 0.96],
        [1.06, 0.9],
      ],
      limeC,
      { start: 'top 82%', end: 'bottom 62%' },
    ),
    new Ribbon(
      stage,
      $('.services'),
      [
        [1.06, -0.03],
        [0.82, 0.0],
        [0.5, 0.03],
        [0.3, 0.14],
        [0.27, 0.33],
        [0.44, 0.45],
        [0.66, 0.4],
        [0.74, 0.24],
        [0.62, 0.1],
        [0.52, 0.2],
        [0.7, 0.52],
        [0.9, 0.76],
        [1.06, 0.9],
      ],
      quietC,
      { start: 'top 80%', end: 'bottom 85%' },
    ),
  ];

  performance.mark('ng:gl-built');
  await Promise.all([hero.warm(), loop?.warm()]);
  performance.mark('ng:gl-compiled');

  const frame = (time: number, dt: number) => {
    for (const r of ribbons) r.update(dt);
    stage.render(time, dt);
  };

  // draw once before the CSS placeholders step aside, so nothing flashes
  if (env.reduced) hero.settle(6);
  frame(performance.now() / 1000, 1 / 60);
  document.documentElement.classList.add('gl-on');
  performance.mark('ng:gl-on');
  hero.start();
  ScrollTrigger.refresh();

  if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__ng = { hero, loop, stage };
  return frame;
}
