import type { ReactNode } from "react";
import { MaskLines } from "../motion/MaskLines";
import { SITE } from "../data/site";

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
      <span className="cap-icon cap-dev" aria-hidden="true">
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
    desc: "deployed, measured, kept healthy after launch.",
    icon: (
      <span className="cap-icon cap-care" aria-hidden="true">
        <span className="ring" />
        <span className="arrow">↗</span>
      </span>
    ),
  },
];

export function AboutMode() {
  return (
    <div className="absolute inset-0 overflow-y-auto px-5 pb-24 pt-2 md:px-10 md:pb-10">
      <MaskLines
        as="h1"
        immediate
        className="t-heading max-w-xl lowercase text-paper"
        lines={["i'm yves.", "noirgrid is my studio", "of one — for now."]}
      />
      <p className="t-body mt-8 max-w-md text-paper/70">
        based in kigali, building for anywhere. i care about the two halves equally: how a
        site looks and moves, and how it's built underneath. real projects, shipped and
        looked after — from live auction platforms to artist portfolios.
      </p>
      <p className="t-body mt-4 max-w-md text-paper/70">
        if it's in the work list, i designed it, built it, or both.
      </p>

      <div className="mt-12 grid max-w-2xl grid-cols-1 gap-px bg-paper/15 sm:grid-cols-2">
        {CAPS.map((c) => (
          <div key={c.title} className="group bg-ink p-6 text-paper transition-colors duration-300 hover:bg-paper/5">
            {c.icon}
            <h3 className="t-sub mt-6 lowercase text-paper">{c.title}</h3>
            <p className="t-body mt-2 text-paper/60">{c.desc}</p>
          </div>
        ))}
      </div>

      <div className="t-label mt-12 flex flex-wrap items-center gap-6 text-paper/60">
        {SITE.socials.map((s) =>
          s.href ? (
            <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className="text-paper hover:text-lime">
              {s.label} ↗
            </a>
          ) : (
            <span key={s.label}>{s.label} — soon</span>
          ),
        )}
      </div>
    </div>
  );
}
