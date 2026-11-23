import { useEffect, useState } from "react";
import { FitText } from "../motion/FitText";
import { LabelRoll } from "../motion/LabelRoll";
import { scrollToTarget } from "../lib/motion";
import { SITE } from "../data/site";

function KigaliTime() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      timeZone: SITE.timezone,
    });
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  return <span className="t-num">{time} kigali</span>;
}

export function Footer() {
  return (
    <footer className="bg-paper px-5 pb-8 pt-20 md:px-8" aria-label="footer">
      <div className="hairline" />
      <div className="t-label mt-6 flex flex-wrap items-center justify-between gap-4 text-ash">
        <span>say hi — {SITE.contactEmail || "email coming soon"}</span>
        <span className="flex items-center gap-5">
          {SITE.socials.map((s) =>
            s.href ? (
              <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className="group text-ink">
                <LabelRoll>{s.label}</LabelRoll>
              </a>
            ) : (
              <span key={s.label} className="text-ash/60">{s.label} — soon</span>
            ),
          )}
        </span>
        <KigaliTime />
        <button
          type="button"
          onClick={() => scrollToTarget(0)}
          className="t-label group text-ink"
          data-cursor="top"
        >
          <LabelRoll>back to top ↑</LabelRoll>
        </button>
      </div>
      <FitText className="mt-10 w-full font-medium lowercase leading-none tracking-tight">
        no<span className="wordmark-i">i</span>rgr<span className="wordmark-i">i</span>d
      </FitText>
      <p className="t-num mt-6 text-ash">© 2026 noirgrid — designed & built by yves</p>
    </footer>
  );
}
