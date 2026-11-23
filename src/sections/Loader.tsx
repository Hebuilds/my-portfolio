import { useLayoutEffect, useRef, useState } from "react";
import { gsap, EASE, getLenis, reducedMotion } from "../lib/motion";
import { loaderWillPlay, markLoaderSeen } from "../lib/intro";
import { NMark } from "../components/NMark";

/**
 * First-load loader: the three N-mark shapes assemble in perspective while a
 * counter ticks to 100, then the whole overlay wipes up. Short version on
 * repeat visits (sessionStorage), instant with reduced motion.
 */
export function Loader() {
  const [gone, setGone] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    if (reducedMotion()) {
      markLoaderSeen();
      setGone(true);
      return;
    }

    const lenis = getLenis();
    lenis?.stop();
    const counter = counterRef.current;
    const stage = root.querySelector<HTMLElement>(".ld-stage");
    const bar = root.querySelector<SVGLineElement>(".ld-bar");
    const tri = root.querySelector<SVGPathElement>(".ld-tri");
    const limeTri = root.querySelector<SVGPathElement>(".ld-lime");

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          markLoaderSeen();
          lenis?.start();
          setGone(true);
        },
      });

      if (loaderWillPlay && stage && bar && tri && limeTri) {
        // bar draws in; triangles land; the whole mark settles out of perspective
        const barLen = Math.hypot(78 - 22, 84 - 16);
        gsap.set(bar, {
          strokeDasharray: barLen,
          strokeDashoffset: barLen,
        });
        gsap.set(stage, {
          rotateX: 38,
          rotateY: -16,
          scale: 0.7,
          transformPerspective: 900,
        });
        gsap.set(tri, {
          scale: 0,
          rotate: -24,
          transformOrigin: "20% 90%",
        });
        gsap.set(limeTri, {
          scale: 0,
          rotate: 28,
          x: 14,
          y: -14,
          transformOrigin: "85% 15%",
        });

        tl.to(bar, { strokeDashoffset: 0, duration: 0.8, ease: EASE.inOut }, 0.15)
          .to(stage, { rotateX: 0, rotateY: 0, scale: 1, duration: 1.5, ease: EASE.out }, 0.2)
          .to(tri, { scale: 1, rotate: 0, duration: 0.55, ease: EASE.out }, 0.75)
          .to(limeTri, { scale: 1, rotate: 0, x: 0, y: 0, duration: 0.6, ease: EASE.pop }, 0.95);

        if (counter) {
          const num = { v: 0 };
          tl.to(
            num,
            {
              v: 100,
              duration: 1.5,
              ease: "power2.inOut",
              onUpdate: () => {
                counter.textContent = String(Math.round(num.v)).padStart(3, "0");
              },
            },
            0.1,
          );
        }
        tl.to(stage, { scale: 1.05, duration: 0.4, ease: EASE.inOut }, "+=0.1");
        tl.to(root, { clipPath: "inset(0 0 100% 0)", duration: 0.62, ease: EASE.inOut }, "<0.1");
      } else {
        // repeat visit: quick wipe
        tl.to(root, { clipPath: "inset(0 0 100% 0)", duration: 0.5, ease: EASE.inOut, delay: 0.25 });
      }
    }, root);

    return () => {
      ctx.revert();
      // StrictMode may kill the timeline before onComplete — never leave scroll stopped
      lenis?.start();
    };
  }, []);

  if (gone) return null;
  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-paper"
      style={{ clipPath: "inset(0 0 0% 0)" }}
      aria-hidden="true"
    >
      <div className="ld-stage w-[30vmin] min-w-36 max-w-64">
        <NMark
          className="h-auto w-full text-ink"
          partClass={{ bar: "ld-bar", tri: "ld-tri", limeTri: "ld-lime" }}
        />
      </div>
      <div className="t-num absolute bottom-6 left-6 flex items-center gap-2 text-ash">
        <span className="lime-dot" style={{ width: 6, height: 6 }} />
        <span ref={counterRef}>000</span>
      </div>
      <div className="t-label absolute bottom-6 right-6 text-ash">noirgrid</div>
    </div>
  );
}
