import { gsap, EASE, reducedMotion } from "../lib/motion";
import { useGsap } from "../lib/useGsap";
import { Hero } from "./Hero";

/**
 * The book moment: while pinned, the hero tilts back in perspective like a
 * sheet on a table, then its two halves part like doors, revealing the dark
 * "selected work" layer beneath. Desktop only; stacks plainly on mobile.
 */
export function FlipReveal() {
  const ref = useGsap<HTMLDivElement>(({ root }) => {
    if (reducedMotion()) return;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 900px)", () => {
      const card = root.querySelector<HTMLElement>(".flip-card");
      const desk = root.querySelector<HTMLElement>(".hero-desk");
      const grid = root.querySelector<HTMLElement>(".hero-grid");
      const reveal = root.querySelector<HTMLElement>(".flip-reveal");
      const revealInner = root.querySelector<HTMLElement>(".flip-reveal-inner");
      if (!card || !desk || !grid || !reveal || !revealInner) return;

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.6,
        },
      });

      // stage 1: the sheet tilts back and shrinks on the table
      tl.to(card, {
        rotateX: 12,
        scale: 0.84,
        yPercent: -3,
        duration: 0.42,
        ease: EASE.inOut,
      })
        // stage 2: the two halves part like doors
        .to(desk, { xPercent: -138, rotateY: 16, duration: 0.58 }, 0.42)
        .to(grid, { xPercent: 138, rotateY: -16, duration: 0.58 }, 0.42)
        .to(card, { scale: 0.9, duration: 0.58 }, 0.42)
        // the dark layer settles as it is uncovered
        .fromTo(
          revealInner,
          { scale: 0.92, opacity: 0.4 },
          { scale: 1, opacity: 1, duration: 0.5 },
          0.4,
        );

      gsap.set(reveal, { visibility: "visible" });
      gsap.set(card, { transformPerspective: 1400, transformOrigin: "50% 40%" });
      gsap.set([desk, grid], { willChange: "transform" });
    });
    return () => mm.revert();
  }, []);

  return (
    <div ref={ref} className="relative md:h-[280vh]">
      <div className="flex flex-col md:sticky md:top-0 md:block md:h-svh md:overflow-hidden">
        {/* dark layer behind the doors */}
        <div
          className="flip-reveal on-ink relative z-0 order-2 flex h-[55svh] items-center justify-center overflow-hidden bg-ink md:invisible md:absolute md:inset-0 md:h-auto"
          style={{
            backgroundImage:
              "radial-gradient(rgba(244,245,241,0.08) 1.2px, transparent 1.2px)",
            backgroundSize: "26px 26px",
          }}
        >
          <div className="flip-reveal-inner text-center">
            <p className="t-label mb-4 text-paper/50">scroll — the desk opens</p>
            <h2 className="t-display lowercase text-paper">
              selected work<span className="inline-block h-[0.13em] w-[0.13em] rounded-full bg-lime" />
            </h2>
            <p className="t-num mt-4 text-paper/50">01 — 08</p>
          </div>
        </div>
        {/* the sheet (hero split) */}
        <div className="flip-card relative z-10 order-1 will-change-transform">
          <Hero />
        </div>
      </div>
    </div>
  );
}
