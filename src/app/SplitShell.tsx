import { useCallback, useEffect, useState } from "react";
import { companionBus, modeFromHash, type Mode } from "../lib/companionBus";
import { Instrument } from "../left/Instrument";
import { TopBar } from "../right/TopBar";
import { WorkBrowser } from "../right/WorkBrowser";
import { AboutMode } from "../right/AboutMode";
import { RequestMode } from "../right/RequestMode";
import { MODES } from "../lib/companionBus";

/** The whole site: instrument (left) | stage (right), three modes, no page scroll on desktop. */
export function SplitShell() {
  const [mode, setMode] = useState<Mode>(() => modeFromHash());

  const goTo = useCallback((m: Mode) => {
    setMode(m);
    if (window.location.hash !== `#${m}`) window.history.pushState(null, "", `#${m}`);
    companionBus.emit({ type: "mode", mode: m });
  }, []);

  useEffect(() => {
    const onHash = () => {
      const m = modeFromHash();
      setMode(m);
      companionBus.emit({ type: "mode", mode: m });
    };
    window.addEventListener("hashchange", onHash);
    window.addEventListener("popstate", onHash);
    companionBus.emit({ type: "mode", mode: modeFromHash() });
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("popstate", onHash);
    };
  }, []);

  return (
    <div className="flex min-h-svh flex-col md:h-svh md:flex-row md:overflow-hidden">
      <Instrument mode={mode} onRequest={() => goTo("request")} />
      <section
        className="relative flex min-h-[70svh] flex-1 flex-col overflow-hidden border-ink/12 bg-paper pb-16 md:min-h-0 md:border-l md:pb-0"
        aria-label="stage"
      >
        <TopBar mode={mode} onMode={goTo} />
        <div key={mode} className="stage-enter relative flex-1">
          {mode === "work" && <WorkBrowser />}
          {mode === "about" && <AboutMode />}
          {mode === "request" && <RequestMode />}
        </div>
        {mode !== "request" && (
          <button
            type="button"
            onClick={() => goTo("request")}
            className="cta-float t-sub group absolute bottom-20 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full bg-lime px-7 py-3.5 font-medium lowercase text-ink md:bottom-7"
            data-cursor="let's go"
          >
            want a website? — write to me →
          </button>
        )}
      </section>
      {/* mobile dock */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-center gap-2 border-t border-ink/15 bg-paper/90 px-4 py-3 backdrop-blur-sm md:hidden"
        aria-label="modes"
      >
        {MODES.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => goTo(m)}
            className={`t-label rounded-full px-4 py-2 transition-colors ${
              mode === m ? "bg-ink text-paper" : "text-ink/60"
            }`}
          >
            {m}
          </button>
        ))}
      </nav>
    </div>
  );
}
