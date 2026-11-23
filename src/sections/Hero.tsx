import { useRef } from "react";
import { MaskLines } from "../motion/MaskLines";
import { LabelRoll } from "../motion/LabelRoll";
import { ReactiveGridCanvas } from "../canvas/ReactiveGridCanvas";
import { gridBus } from "../lib/gridBus";
import { messageDraft } from "../lib/draft";
import { scrollToTarget } from "../lib/motion";
import { introDelay } from "../lib/intro";
import { SITE } from "../data/site";

const ACTIONS = [
  { label: "dm me", target: "#contact" },
  { label: "book a call", target: "#contact" },
  { label: "see work ↓", target: "#work" },
];

/** The split: desk (left, actionable) | grid (right, reactive canvas). */
export function Hero() {
  const inputRef = useRef<HTMLInputElement>(null);
  const d = introDelay();

  return (
    <section className="flex min-h-svh flex-col md:h-svh md:flex-row" aria-label="intro">
      {/* ---- the desk ---- */}
      <div className="hero-desk relative flex flex-1 flex-col justify-center bg-paper px-5 pb-10 pt-28 md:w-1/2 md:px-10 md:pb-16">
        <p
          className="t-label mb-6 text-ash"
          style={{ animation: `fadeUp 0.8s ${d + 0.5}s both` }}
        >
          noirgrid — {SITE.city}
        </p>
        <MaskLines
          as="h1"
          immediate
          delay={d}
          className="t-display lowercase"
          lines={[
            "i design &",
            "build websites",
            <span key="m">
              that move<span className="inline-block h-[0.14em] w-[0.14em] rounded-full bg-lime align-baseline" />
            </span>,
          ]}
        />
        <div
          className="mt-10 flex flex-wrap items-center gap-3"
          style={{ animation: `fadeUp 0.8s ${d + 0.6}s both` }}
        >
          {ACTIONS.map((a) => (
            <button
              key={a.label}
              type="button"
              className="t-label group rounded-full border border-ink/40 px-5 py-2.5 text-ink transition-colors duration-300 hover:bg-ink hover:text-paper"
              onClick={() => scrollToTarget(a.target)}
              onPointerEnter={() => gridBus.emit({ type: "pulse" })}
            >
              <LabelRoll>{a.label}</LabelRoll>
            </button>
          ))}
        </div>
        <div
          className="field mt-12 max-w-sm"
          style={{ animation: `fadeUp 0.8s ${d + 0.75}s both` }}
        >
          <label htmlFor="quick-msg" className="t-label text-ash">
            quick message — the grid is listening
          </label>
          <input
            ref={inputRef}
            id="quick-msg"
            type="text"
            placeholder="say hi…"
            autoComplete="off"
            onFocus={() => gridBus.emit({ type: "excite", amount: 0.55 })}
            onBlur={() => gridBus.emit({ type: "calm" })}
            onInput={(e) => {
              gridBus.emit({ type: "excite", amount: 0.9 });
              messageDraft.set((e.target as HTMLInputElement).value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                scrollToTarget("#contact");
              }
            }}
          />
          <p className="t-num mt-2 text-ash/70">press enter ↵ to continue below</p>
        </div>
      </div>

      {/* ---- the grid ---- */}
      <div className="hero-grid on-ink relative h-[42svh] overflow-hidden bg-ink md:h-auto md:w-1/2">
        <ReactiveGridCanvas />
        <p className="t-label pointer-events-none absolute bottom-5 left-5 text-paper/50">
          the grid reacts — move, type, hover
        </p>
        <p className="t-label pointer-events-none absolute bottom-5 right-5 hidden text-paper/50 md:block">
          scroll ↓
        </p>
      </div>
    </section>
  );
}
