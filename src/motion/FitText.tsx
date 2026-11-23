import { useLayoutEffect, useRef, type ReactNode } from "react";

/** Scales its text so one line spans the container exactly (footer wordmark). */
export function FitText({
  text,
  className,
  children,
}: {
  text?: string;
  className?: string;
  children?: ReactNode;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const spanRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const span = spanRef.current;
    if (!box || !span) return;
    const fit = () => {
      span.style.fontSize = "100px";
      const w = span.getBoundingClientRect().width;
      if (w > 0) span.style.fontSize = `${(box.clientWidth / w) * 100}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    if (document.fonts?.ready) document.fonts.ready.then(fit).catch(() => {});
    return () => ro.disconnect();
  }, [text]);

  return (
    <div ref={boxRef} className={className} style={{ overflow: "hidden" }}>
      <span
        ref={spanRef}
        style={{ display: "inline-block", whiteSpace: "nowrap", lineHeight: 0.95 }}
      >
        {children ?? text}
      </span>
    </div>
  );
}
