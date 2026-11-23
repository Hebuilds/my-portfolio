import { gsap, EASE, reducedMotion } from "../lib/motion";
import { useGsap } from "../lib/useGsap";
import { MaskLines } from "../motion/MaskLines";

/** Lime line-bloom: stems draw themselves, buds pop, then the piece sways. */
function LineBloom() {
  const ref = useGsap<HTMLDivElement>(({ root }) => {
    const stems = root.querySelectorAll<SVGPathElement>(".bloom-stem");
    const buds = root.querySelectorAll<SVGCircleElement>(".bloom-bud");
    if (reducedMotion()) return;

    stems.forEach((s) => {
      const len = s.getTotalLength();
      gsap.set(s, { strokeDasharray: len, strokeDashoffset: len });
    });
    gsap.set(buds, { scale: 0, transformOrigin: "50% 50%" });

    const tl = gsap.timeline({
      scrollTrigger: { trigger: root, start: "top 78%", once: true },
    });
    tl.to(stems, {
      strokeDashoffset: 0,
      duration: 1.7,
      ease: EASE.inOut,
      stagger: 0.14,
    }).to(buds, { scale: 1, duration: 0.6, ease: EASE.pop, stagger: 0.1 }, "-=0.9");

    gsap.to(root.querySelector("svg"), {
      rotate: 1.6,
      duration: 4,
      yoyo: true,
      repeat: -1,
      ease: "sine.inOut",
      transformOrigin: "50% 100%",
    });
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className="mx-auto w-full max-w-md">
      <svg viewBox="0 0 400 380" fill="none" className="w-full">
        <path className="bloom-stem" d="M200 370 C 200 290, 180 240, 150 170 C 135 135, 140 100, 160 70" stroke="#A6D800" strokeWidth="2.5" />
        <path className="bloom-stem" d="M200 370 C 205 300, 230 250, 265 200 C 285 172, 290 140, 282 108" stroke="#A6D800" strokeWidth="2.5" />
        <path className="bloom-stem" d="M200 370 C 196 320, 170 300, 120 280 C 90 268, 72 246, 66 218" stroke="#0B0D12" strokeWidth="1.8" opacity="0.6" />
        <path className="bloom-stem" d="M200 370 C 208 330, 250 316, 300 300 C 326 291, 342 272, 348 248" stroke="#0B0D12" strokeWidth="1.8" opacity="0.6" />
        <path className="bloom-stem" d="M200 370 C 198 330, 198 290, 200 250 C 202 210, 206 170, 204 130" stroke="#A6D800" strokeWidth="2" opacity="0.8" />
        <circle className="bloom-bud" cx="160" cy="70" r="9" fill="#A6D800" />
        <circle className="bloom-bud" cx="282" cy="108" r="7" fill="#A6D800" />
        <circle className="bloom-bud" cx="66" cy="218" r="5" fill="#0B0D12" />
        <circle className="bloom-bud" cx="348" cy="248" r="5" fill="#0B0D12" />
        <circle className="bloom-bud" cx="204" cy="130" r="6" fill="#0B0D12" />
      </svg>
      <p className="t-label mt-4 text-center text-ash">ideas grow on the grid</p>
    </div>
  );
}

export function About() {
  return (
    <section id="about" className="bg-paper px-5 py-24 md:px-8 md:py-32" aria-label="about">
      <div className="t-label flex items-center gap-3 text-ash">
        <span className="lime-dot" style={{ width: 6, height: 6 }} />
        <span>03 — about</span>
      </div>
      <div className="hairline mt-4" />
      <div className="mt-12 grid grid-cols-1 items-center gap-14 md:grid-cols-2">
        <div>
          <MaskLines
            as="h2"
            className="t-heading lowercase"
            lines={["i'm yves.", "noirgrid is my studio", "of one — for now."]}
          />
          <p className="t-body mt-8 max-w-md text-ash">
            based in kigali, building for anywhere. i care about the two halves equally:
            how a site looks and moves, and how it's built underneath. real projects,
            shipped and looked after — from live auction platforms to artist portfolios.
          </p>
          <p className="t-body mt-4 max-w-md text-ash">
            if it's on this page, i designed it, built it, or both.
          </p>
        </div>
        <LineBloom />
      </div>
    </section>
  );
}
