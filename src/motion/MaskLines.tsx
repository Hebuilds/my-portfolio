import type { ReactNode } from "react";
import { gsap, EASE, reducedMotion } from "../lib/motion";
import { useGsap } from "../lib/useGsap";

type MaskLinesProps = {
  lines: ReactNode[];
  className?: string;
  lineClassName?: string;
  /** play on mount instead of on scroll into view */
  immediate?: boolean;
  delay?: number;
  stagger?: number;
  as?: "h1" | "h2" | "h3" | "p" | "div";
};

/** The signature text reveal: each line rises out of an overflow mask. */
export function MaskLines({
  lines,
  className,
  lineClassName,
  immediate = false,
  delay = 0,
  stagger = 0.09,
  as: Tag = "div",
}: MaskLinesProps) {
  const ref = useGsap<HTMLDivElement>(({ root }) => {
    const spans = root.querySelectorAll<HTMLElement>(".mask-line > span");
    if (reducedMotion()) return;
    const from: gsap.TweenVars = { yPercent: 116, y: 0 };
    const to: gsap.TweenVars = {
      yPercent: 0,
      y: 0,
      duration: 1.15,
      ease: EASE.out,
      stagger,
      delay,
    };
    if (immediate) {
      gsap.fromTo(spans, from, to);
    } else {
      gsap.fromTo(spans, from, {
        ...to,
        scrollTrigger: { trigger: root, start: "top 85%", once: true },
      });
    }
  }, []);

  return (
    <Tag ref={ref as never} className={className}>
      {lines.map((line, i) => (
        <span className={`mask-line ${lineClassName ?? ""}`} key={i}>
          <span>{line}</span>
        </span>
      ))}
    </Tag>
  );
}
