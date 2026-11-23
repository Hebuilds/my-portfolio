import { useState } from "react";
import { LabelRoll } from "../motion/LabelRoll";

/** quynh-style INVERT COLOR: swaps ink and paper site-wide via :root[data-invert]. */
export function InvertToggle() {
  const [inverted, setInverted] = useState(
    () => document.documentElement.hasAttribute("data-invert"),
  );
  const toggle = () => {
    const next = !inverted;
    setInverted(next);
    document.documentElement.toggleAttribute("data-invert", next);
  };
  return (
    <button type="button" onClick={toggle} className="t-label group flex items-center gap-2 text-ash hover:text-ink">
      <span className={`inline-block h-3 w-3 border border-ink/50 transition-colors ${inverted ? "bg-ink" : "bg-transparent"}`} />
      <LabelRoll>invert color</LabelRoll>
    </button>
  );
}
