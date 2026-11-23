import { useLayoutEffect, useRef } from "react";
import { gsap, getLenis, reducedMotion, isTouch } from "../lib/motion";

/** The site's own scrollbar: hairline track, lime thumb, mono % readout. */
export function ScrollRail() {
  const railRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const pctRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (reducedMotion() || isTouch()) return;
    const rail = railRef.current;
    const thumb = thumbRef.current;
    const pct = pctRef.current;
    if (!rail || !thumb || !pct) return;

    const THUMB_H = 44;
    let hideTimer = 0;
    let raf = 0;

    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      const travel = rail.clientHeight - THUMB_H;
      thumb.style.transform = `translateY(${p * travel}px)`;
      pct.style.transform = `translateY(${p * travel}px)`;
      pct.textContent = String(Math.round(p * 100)).padStart(3, "0");
      gsap.to(pct, { opacity: 1, duration: 0.2 });
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(
        () => gsap.to(pct, { opacity: 0, duration: 0.5 }),
        900,
      );
    };

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    update();
    gsap.set(pct, { opacity: 0 });

    const jump = (e: PointerEvent) => {
      const rect = rail.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(p * max, { duration: 0.9 });
      else window.scrollTo({ top: p * max });
    };
    rail.addEventListener("pointerdown", jump);

    return () => {
      window.removeEventListener("scroll", onScroll);
      rail.removeEventListener("pointerdown", jump);
      window.clearTimeout(hideTimer);
      cancelAnimationFrame(raf);
    };
  }, []);

  if (isTouch() || reducedMotion()) return null;
  return (
    <div
      ref={railRef}
      aria-hidden="true"
      className="fixed right-0 top-0 z-[80] hidden h-full w-6 md:block"
    >
      <div className="absolute right-[9px] top-0 h-full w-px bg-ink/15" />
      <div
        ref={thumbRef}
        className="absolute right-[7px] top-0 h-11 w-[5px] rounded-full bg-lime"
      />
      <div
        ref={pctRef}
        className="t-num absolute right-4 top-3 text-ash"
        style={{ opacity: 0 }}
      />
    </div>
  );
}
