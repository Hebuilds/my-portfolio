import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PROJECTS } from "../data/projects";
import { drawPoster } from "../canvas/poster";
import { gsap, EASE, reducedMotion } from "../lib/motion";
import { companionBus } from "../lib/companionBus";
import { CaseOverlay } from "./CaseOverlay";

const EASE_CSS = "cubic-bezier(0.16, 1, 0.3, 1)";

const STATUS_ON_INK: Record<string, string> = {
  live: "bg-lime text-ink",
  case: "border border-paper/40 text-paper",
  lab: "border border-paper/25 text-paper/60",
};

/** quynh-style project browser: stacked titles over a full-bleed poster backdrop. */
export function WorkBrowser() {
  const [focus, setFocus] = useState(0);
  const [open, setOpen] = useState(-1);
  const backdropRef = useRef<HTMLCanvasElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const wheelAcc = useRef(0);
  const lastStep = useRef(0);
  const dragY = useRef<number | null>(null);

  // announce the focused project to the instrument
  useEffect(() => {
    const p = PROJECTS[focus];
    companionBus.emit({
      type: "project",
      index: focus,
      total: PROJECTS.length,
      title: p.title,
      year: p.year,
      status: p.status,
      role: p.role,
      flip: p.flip,
    });
  }, [focus]);

  // full-bleed poster backdrop with a settle transition
  useLayoutEffect(() => {
    const canvas = backdropRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;
    const draw = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = parent.clientWidth;
      const H = parent.clientHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      drawPoster(ctx, W, H, PROJECTS[focus], focus);
    };
    draw();
    if (!reducedMotion())
      gsap.fromTo(
        canvas,
        { opacity: 0.2, scale: 1.08 },
        { opacity: 0.42, scale: 1.02, duration: 0.9, ease: EASE.out },
      );
    const ro = new ResizeObserver(draw);
    ro.observe(parent);
    return () => ro.disconnect();
  }, [focus]);

  const step = (dir: number) => {
    const now = performance.now();
    if (now - lastStep.current < 320) return;
    lastStep.current = now;
    setFocus((f) => Math.max(0, Math.min(PROJECTS.length - 1, f + dir)));
  };

  // keys while the browser is on screen
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (open >= 0) return;
      if (e.key === "ArrowDown") step(1);
      if (e.key === "ArrowUp") step(-1);
      if (e.key === "Enter") setOpen(focus);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focus, open]);

  const p = PROJECTS[focus];

  return (
    <div
      ref={rootRef}
      className="absolute inset-0 touch-none select-none overflow-hidden"
      onWheel={(e) => {
        wheelAcc.current += e.deltaY;
        if (Math.abs(wheelAcc.current) > 70) {
          step(Math.sign(wheelAcc.current));
          wheelAcc.current = 0;
        }
      }}
      onPointerDown={(e) => (dragY.current = e.clientY)}
      onPointerMove={(e) => {
        if (dragY.current === null) return;
        const dy = e.clientY - dragY.current;
        if (Math.abs(dy) > 56) {
          step(dy < 0 ? 1 : -1);
          dragY.current = e.clientY;
        }
      }}
      onPointerUp={() => (dragY.current = null)}
      onPointerLeave={() => (dragY.current = null)}
    >
      <canvas ref={backdropRef} className="absolute inset-0 h-full w-full" style={{ opacity: 0.42 }} aria-hidden="true" />
      <div className="absolute inset-0 bg-ink/35" aria-hidden="true" />

      {/* stacked titles */}
      <div className="absolute inset-0 flex items-center justify-center">
        {PROJECTS.map((proj, i) => {
          const d = i - focus;
          if (Math.abs(d) > 2)
            return null;
          const op = d === 0 ? 1 : Math.abs(d) === 1 ? 0.4 : 0.14;
          const sc = d === 0 ? 1 : Math.abs(d) === 1 ? 0.62 : 0.45;
          return (
            <button
              key={proj.id}
              type="button"
              onClick={() => (d === 0 ? setOpen(i) : setFocus(i))}
              data-cursor={d === 0 ? "open" : undefined}
              className="absolute w-full px-6 text-center lowercase text-paper"
              style={{
                transform: `translateY(${d * 92}px) scale(${sc})`,
                opacity: op,
                transition: `transform 0.65s ${EASE_CSS}, opacity 0.65s ${EASE_CSS}`,
                fontSize: "clamp(30px, 4.6vw, 64px)",
                fontWeight: 500,
                letterSpacing: "-0.03em",
                lineHeight: 1.05,
              }}
            >
              {d === 0 && (
                <span className="t-label mb-1 block text-paper/60" style={{ letterSpacing: "0.08em" }}>
                  {proj.role}
                </span>
              )}
              {proj.title}
            </button>
          );
        })}
      </div>

      {/* corners */}
      <div className="t-num pointer-events-none absolute bottom-5 left-5 text-paper/70 md:bottom-6 md:left-8">
        {String(focus + 1).padStart(2, "0")} — {String(PROJECTS.length).padStart(2, "0")}
      </div>
      <div className="pointer-events-none absolute bottom-5 right-5 flex items-center gap-3 md:bottom-6 md:right-8">
        <span className={`t-label rounded-full px-3 py-1 ${STATUS_ON_INK[p.status]}`}>{p.status}</span>
        <span className="t-num text-paper/70">{p.year}</span>
      </div>
      <div className="t-label pointer-events-none absolute left-1/2 top-16 -translate-x-1/2 text-paper/40 md:top-20">
        scroll · click to open
      </div>

      {open >= 0 && <CaseOverlay project={PROJECTS[open]} index={open} onClose={() => setOpen(-1)} />}
    </div>
  );
}
