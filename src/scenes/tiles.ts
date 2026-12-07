import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace, TextureLoader, VideoTexture, type Texture } from 'three';
import { env } from '../core/env';
import type { Stage } from '../gl/stage';
import type { View } from '../gl/view';

function prep<T extends Texture>(tex: T, stage: Stage): T {
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = Math.min(4, stage.renderer.capabilities.getMaxAnisotropy());
  return tex;
}

/**
 * The page's pictures. Each is a flat image — a screenshot, a playing recording,
 * or drawn artwork — handed to a WebGL plane, which is what lets it arrive with
 * the liquid wipe and be dragged around by the water under the cursor.
 */
export class Tiles {
  private canvasTex: CanvasTexture[] = [];

  constructor(private stage: Stage) {
    // drawn artwork is redrawn when colours invert
    window.addEventListener('posters:redraw', () => this.canvasTex.forEach((t) => (t.needsUpdate = true)));
  }

  private bind(el: HTMLElement, distort: number): View | null {
    const canvas = el.querySelector<HTMLCanvasElement>(':scope > canvas');
    const img = el.querySelector<HTMLImageElement>(':scope > img');
    const video = el.querySelector<HTMLVideoElement>(':scope > video');
    if (!canvas && !img) return null;
    const view = this.stage.addView(el);
    view.u.uDistort.value = distort;

    const takeOver = (tex: Texture, aspect: number) => {
      view.setTexture(tex, aspect);
      // already on screen: swap in place. Still below: arrive with the liquid wipe.
      const below = el.getBoundingClientRect().top > window.innerHeight * 0.92;
      view.u.uReveal.value = below && !env.reduced ? 0 : 1;
      el.classList.add('is-gl');
      if (below)
        ScrollTrigger.create({
          trigger: el,
          start: 'top 92%',
          once: true,
          onEnter: () => gsap.to(view.u.uReveal, { value: 1, duration: env.reduced ? 0 : 1.7, ease: 'power3.out' }),
        });
    };

    if (canvas) {
      const tex = prep(new CanvasTexture(canvas), this.stage);
      this.canvasTex.push(tex);
      takeOver(tex, canvas.width / canvas.height);
    } else if (img) {
      // fetch the picture a screen or so before it is needed, not at start-up
      const io = new IntersectionObserver(
        (entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          io.disconnect();
          new TextureLoader().load(img.currentSrc || img.src, (tex) => {
            if (!view.u.uTex.value) takeOver(prep(tex, this.stage), tex.image.width / tex.image.height);
          });
        },
        { rootMargin: '900px 0px' },
      );
      io.observe(el);
    }

    if (video) {
      // once the recording is running, the plane shows it instead of the still
      let vt: VideoTexture | null = null;
      video.addEventListener('playing', () => {
        if (!vt) {
          vt = new VideoTexture(video);
          vt.colorSpace = SRGBColorSpace;
        }
        // video frames reach the shader with their colours undecoded; the shader decodes them,
        // otherwise every recording looks bleached
        view.u.uRawSrgb.value = 1;
        if (view.u.uTex.value) view.setTexture(vt, video.videoWidth / video.videoHeight);
        else takeOver(vt, video.videoWidth / video.videoHeight);
      });
    }
    return view;
  }

  /** Work thumbnails: liquid entrance, zoom + stronger drag on hover. */
  bindThumbs(els: HTMLElement[]) {
    els.forEach((el) => {
      const view = this.bind(el, 0.05);
      if (!view) return;
      const item = el.closest<HTMLElement>('.work__item');
      item?.addEventListener('pointerenter', () => gsap.to(view.u.uHover, { value: 1, duration: 0.9, ease: 'power3.out' }));
      item?.addEventListener('pointerleave', () => gsap.to(view.u.uHover, { value: 0, duration: 1.1, ease: 'power3.out' }));
    });
  }

  /** The lime panel behind the request form: drawn here so the ring can rest on top of it. */
  bindPanel(el: HTMLElement): View | null {
    return this.bind(el, 0.03);
  }

  /** The request banner. */
  bindBanner(el: HTMLElement): View | null {
    const view = this.bind(el, 0.06);
    if (view) {
      el.addEventListener('pointerenter', () => gsap.to(view.u.uHover, { value: 1, duration: 0.9, ease: 'power3.out' }));
      el.addEventListener('pointerleave', () => gsap.to(view.u.uHover, { value: 0, duration: 1.1, ease: 'power3.out' }));
    }
    return view;
  }
}
