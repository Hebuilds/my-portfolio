import { useLayoutEffect, useRef, useState } from "react";
import { gsap, EASE, isTouch, reducedMotion } from "../lib/motion";

/**
 * Custom cursor: a small ink dot in difference blend (inverts what it crosses),
 * blooming with a lime chip label over any [data-cursor="label"] element.
 */
export function Cursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const chipRef = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState<string>("");

  useLayoutEffect(() => {
    if (isTouch() || reducedMotion()) return;
    const dot = dotRef.current;
    const chip = chipRef.current;
    if (!dot || !chip) return;

    document.documentElement.classList.add("has-cursor");

    const dx = gsap.quickTo(dot, "x", { duration: 0.12, ease: "power3" });
    const dy = gsap.quickTo(dot, "y", { duration: 0.12, ease: "power3" });
    const cx = gsap.quickTo(chip, "x", { duration: 0.38, ease: "power3" });
    const cy = gsap.quickTo(chip, "y", { duration: 0.38, ease: "power3" });

    const move = (e: PointerEvent) => {
      dx(e.clientX);
      dy(e.clientY);
      cx(e.clientX);
      cy(e.clientY);
    };

    let current: HTMLElement | null = null;
    const over = (e: PointerEvent) => {
      const target = (e.target as HTMLElement).closest<HTMLElement>("[data-cursor]");
      if (target === current) return;
      current = target;
      if (target) {
        setLabel(target.dataset.cursor ?? "");
        gsap.to(dot, { scale: 2.6, duration: 0.45, ease: EASE.pop });
        gsap.to(chip, { scale: 1, opacity: 1, duration: 0.45, ease: EASE.pop });
      } else {
        gsap.to(dot, { scale: 1, duration: 0.35, ease: EASE.out });
        gsap.to(chip, { scale: 0.4, opacity: 0, duration: 0.3, ease: EASE.out });
      }
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", over, { passive: true });
    return () => {
      document.documentElement.classList.remove("has-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
    };
  }, []);

  if (isTouch()) return null;
  return (
    <>
      <div
        ref={dotRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[90] -ml-[6px] -mt-[6px] h-3 w-3 rounded-full bg-white mix-blend-difference"
      />
      <div
        ref={chipRef}
        aria-hidden="true"
        className="t-label pointer-events-none fixed left-0 top-0 z-[91] -ml-5 mt-4 rounded-full bg-lime px-2.5 py-1 text-ink opacity-0"
        style={{ transform: "scale(0.4)" }}
      >
        {label}
      </div>
    </>
  );
}
