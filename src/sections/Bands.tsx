import { Marquee } from "../motion/Marquee";
import { PixelTrail } from "../motion/PixelTrail";

const Sep = ({ lime = false }: { lime?: boolean }) => (
  <span
    className={`mx-6 inline-block h-3 w-3 md:mx-10 ${lime ? "bg-lime" : "bg-ink/70"}`}
    aria-hidden="true"
  />
);

const words = (list: string[], lime = false) =>
  list.map((w) => (
    <span key={w} className="flex items-center">
      <span className="t-display lowercase">{w}</span>
      <Sep lime={lime} />
    </span>
  ));

/** The verbs, marching. Pointer drops pixel squares over the whole section. */
export function Bands() {
  return (
    <section className="relative overflow-hidden border-y border-ink/15 bg-paper py-6 md:py-10" aria-label="what i do">
      <Marquee speed={30}>{words(["design", "development", "motion", "webgl"], true)}</Marquee>
      <div className="hairline my-5 md:my-8" />
      <Marquee speed={36} reverse className="opacity-70">
        {words(["fast", "minimal", "alive", "yours"])}
      </Marquee>
      <PixelTrail />
    </section>
  );
}
