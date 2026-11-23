import { useEffect, useState } from "react";
import { NMark } from "./NMark";
import { LabelRoll } from "../motion/LabelRoll";
import { scrollToTarget } from "../lib/motion";

const LINKS = [
  { label: "work", target: "#work" },
  { label: "about", target: "#about" },
  { label: "contact", target: "#contact" },
];

export function Header() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
        scrolled ? "bg-paper/80 backdrop-blur-sm" : "bg-transparent"
      }`}
    >
      <div className="flex items-center justify-between px-5 py-4 md:px-8">
        <button
          type="button"
          onClick={() => scrollToTarget(0)}
          className="flex items-center gap-2.5"
          aria-label="noirgrid — back to top"
          data-cursor="top"
        >
          <NMark className="h-7 w-7 text-ink" />
          <span className="t-label hidden text-ink sm:block">noirgrid</span>
        </button>
        <nav className="flex items-center gap-6 md:gap-8">
          {LINKS.map((l) => (
            <button
              key={l.label}
              type="button"
              className="t-label group text-ink"
              onClick={() => scrollToTarget(l.target)}
            >
              <LabelRoll>{l.label}</LabelRoll>
            </button>
          ))}
        </nav>
      </div>
      <div className={`hairline transition-opacity ${scrolled ? "opacity-100" : "opacity-0"}`} />
    </header>
  );
}
