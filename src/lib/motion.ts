import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { Observer } from "gsap/Observer";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, SplitText, Observer);

export const EASE = {
  out: "expo.out",
  inOut: "power4.inOut",
  soft: "power3.out",
  pop: "back.out(1.6)",
} as const;

export const DUR = { fast: 0.6, base: 0.95, slow: 1.4 } as const;

export const reducedMotion = (): boolean =>
  typeof window !== "undefined" &&
  (window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    new URLSearchParams(window.location.search).has("static"));

export const isTouch = (): boolean => {
  if (typeof window === "undefined") return false;
  // ?pointer forces pointer-device features on (testing in emulated panes)
  if (new URLSearchParams(window.location.search).has("pointer")) return false;
  return window.matchMedia("(hover: none), (pointer: coarse)").matches;
};

let lenis: Lenis | null = null;

export function initSmoothScroll(): Lenis | null {
  if (reducedMotion() || lenis) return lenis;
  lenis = new Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    touchMultiplier: 1.6,
  });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis?.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export const getLenis = () => lenis;

export function scrollToTarget(target: string | number | HTMLElement) {
  if (lenis) lenis.scrollTo(target, { offset: 0 });
  else if (typeof target === "number") window.scrollTo({ top: target });
  else {
    const el =
      typeof target === "string"
        ? document.querySelector<HTMLElement>(target)
        : target;
    el?.scrollIntoView();
  }
}

export { gsap, ScrollTrigger, SplitText, Observer };
