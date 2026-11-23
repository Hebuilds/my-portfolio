import type { ReactNode } from "react";
import { gsap, reducedMotion } from "../lib/motion";
import { useGsap } from "../lib/useGsap";

type MarqueeProps = {
  children: ReactNode;
  /** seconds per loop */
  speed?: number;
  reverse?: boolean;
  className?: string;
};

/** Seamless marquee band whose speed is boosted (and reversed) by scroll velocity. */
export function Marquee({ children, speed = 28, reverse = false, className }: MarqueeProps) {
  const ref = useGsap<HTMLDivElement>(({ root }) => {
    const track = root.querySelector<HTMLElement>(".mq-track");
    if (!track) return;
    if (reducedMotion()) return;

    const tween = gsap.to(track, {
      xPercent: reverse ? 50 : -50,
      duration: speed,
      ease: "none",
      repeat: -1,
    });

    let settle: gsap.core.Tween | null = null;
    const onScroll = () => {
      const v = Math.abs(window.__scrollVelocity ?? 0);
      const boost = 1 + Math.min(4, v / 600);
      tween.timeScale(boost * ((window.__scrollVelocity ?? 0) < 0 ? -1 : 1) || 1);
      settle?.kill();
      settle = gsap.to(tween, { timeScale: 1, duration: 1.4, ease: "power2.out" });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div ref={ref} className={`overflow-hidden ${className ?? ""}`}>
      <div className="mq-track flex w-max">
        <div className="flex shrink-0 items-center">{children}</div>
        <div className="flex shrink-0 items-center" aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  );
}

declare global {
  interface Window {
    __scrollVelocity?: number;
  }
}
