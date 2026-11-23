import type { ReactNode } from "react";
import { MaskLines } from "../motion/MaskLines";

type Cap = { title: string; desc: string; icon: ReactNode };

const CAPS: Cap[] = [
  {
    title: "design",
    desc: "identity, layout and type that feel like you — not a template.",
    icon: (
      <span className="cap-icon cap-design" aria-hidden="true">
        <span className="shape-a" />
        <span className="shape-b" />
      </span>
    ),
  },
  {
    title: "development",
    desc: "react, typescript and clean builds that stay fast on phones.",
    icon: (
      <span className="cap-icon cap-dev t-heading" aria-hidden="true">
        <span className="brk">{"{"}</span>
        <span className="dev-dot" />
        <span className="brk">{"}"}</span>
      </span>
    ),
  },
  {
    title: "motion",
    desc: "scroll stories, reveals and canvases — motion designed, not sprinkled.",
    icon: (
      <span className="cap-icon cap-motion" aria-hidden="true">
        <span className="orbit-box" />
        <span className="orbit-dot" />
      </span>
    ),
  },
  {
    title: "ship & care",
    desc: "deployed, measured, kept healthy — your site keeps moving after launch.",
    icon: (
      <span className="cap-icon cap-care" aria-hidden="true">
        <span className="ring" />
        <span className="arrow">↗</span>
      </span>
    ),
  },
];

export function Capabilities() {
  return (
    <section className="bg-paper px-5 py-24 md:px-8 md:py-32" aria-label="capabilities">
      <div className="t-label flex items-center gap-3 text-ash">
        <span className="lime-dot" style={{ width: 6, height: 6 }} />
        <span>02 — what i do</span>
      </div>
      <div className="hairline mt-4" />
      <MaskLines
        as="h2"
        className="t-heading mt-10 max-w-xl lowercase"
        lines={["every project gets", "both halves of me."]}
      />
      <div className="mt-14 grid grid-cols-1 gap-px bg-ink/15 sm:grid-cols-2 lg:grid-cols-4">
        {CAPS.map((c) => (
          <div key={c.title} className="group bg-paper p-6 pb-10 transition-colors duration-300 hover:bg-mist/60 md:p-8">
            {c.icon}
            <h3 className="t-sub mt-8 lowercase">{c.title}</h3>
            <p className="t-body mt-2 text-ash">{c.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
