import { NMark } from "../components/NMark";
import { NClock } from "./NClock";
import { Companion } from "./Companion";
import { InvertToggle } from "./InvertToggle";
import { LabelRoll } from "../motion/LabelRoll";
import type { Mode } from "../lib/companionBus";

/** The left pane: brand, the N-clock, the mode-reactive companion, utilities. */
export function Instrument({ mode, onRequest }: { mode: Mode; onRequest: () => void }) {
  return (
    <aside className="relative z-10 bg-paper md:flex md:h-full md:w-[42%] md:min-w-[320px] md:flex-col" aria-label="instrument">
      {/* compact band (mobile) */}
      <div className="flex items-center justify-between px-5 py-3 md:hidden">
        <span className="flex items-center gap-2.5">
          <NMark className="h-6 w-6 text-ink" />
          <span className="t-label text-ink">noirgrid</span>
        </span>
        <InvertToggle />
      </div>

      {/* full instrument (desktop) */}
      <div className="hidden h-full flex-col px-6 py-5 md:flex">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2.5">
            <NMark className="h-7 w-7 text-ink" />
            <span className="t-label text-ink">noirgrid</span>
          </span>
          <span className="t-label text-ash">folio — 2026</span>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center gap-8 py-6">
          <NClock />
          <Companion mode={mode} />
        </div>

        <div className="flex items-center justify-between">
          <InvertToggle />
          <button
            type="button"
            onClick={onRequest}
            aria-label="request a website"
            className="t-label group rounded-full bg-ink px-5 py-2.5 text-paper"
            data-cursor="let's go"
          >
            <LabelRoll>request →</LabelRoll>
          </button>
        </div>
      </div>
    </aside>
  );
}
