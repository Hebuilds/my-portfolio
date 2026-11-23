import { LabelRoll } from "../motion/LabelRoll";
import { MODES, type Mode } from "../lib/companionBus";
import { SITE } from "../data/site";

export function TopBar({ mode, onMode }: { mode: Mode; onMode: (m: Mode) => void }) {
  return (
    <div className="relative z-20 flex items-center justify-between px-5 py-4 md:px-8 md:py-5">
      <nav className="flex items-center gap-5 md:gap-7" aria-label="modes">
        {MODES.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => onMode(m)}
            aria-label={m}
            aria-current={mode === m ? "page" : undefined}
            className={`t-label group flex items-center gap-1.5 text-paper transition-opacity duration-300 ${
              mode === m ? "opacity-100" : "opacity-50 hover:opacity-80"
            }`}
          >
            <span
              className={`inline-block h-1.5 w-1.5 rounded-full bg-lime transition-transform duration-300 ${
                mode === m ? "scale-100" : "scale-0"
              }`}
            />
            <LabelRoll>{m}</LabelRoll>
          </button>
        ))}
      </nav>
      {SITE.contactEmail ? (
        <a
          href={`mailto:${SITE.contactEmail}`}
          className="t-label group text-paper/80 hover:text-paper"
          data-cursor="say hi"
        >
          <LabelRoll>{SITE.contactEmail} ↗</LabelRoll>
        </a>
      ) : (
        <span className="t-label hidden text-paper/40 sm:block">email — soon</span>
      )}
    </div>
  );
}
