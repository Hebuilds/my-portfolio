import { useEffect, useRef, useState } from "react";
import { PROJECTS, type Project } from "../data/projects";
import { drawPoster } from "../canvas/poster";
import { gsap, EASE, ScrollTrigger, getLenis, isTouch, reducedMotion } from "../lib/motion";
import { useGsap } from "../lib/useGsap";
import { LabelRoll } from "../motion/LabelRoll";

const STATUS_STYLE: Record<Project["status"], string> = {
  live: "bg-lime text-ink",
  case: "border border-ink/35 text-ink",
  lab: "border border-ash/40 text-ash",
};

/** Cursor-following preview that re-resolves from big pixels on every switch. */
function Preview({ active }: { active: number }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const raf = useRef(0);

  // follow the pointer
  useEffect(() => {
    if (isTouch() || reducedMotion()) return;
    const box = boxRef.current;
    if (!box) return;
    const qx = gsap.quickTo(box, "x", { duration: 0.35, ease: "power3" });
    const qy = gsap.quickTo(box, "y", { duration: 0.35, ease: "power3" });
    const move = (e: PointerEvent) => {
      qx(e.clientX + 24);
      qy(e.clientY - 130);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  // pixel-dissolve on project switch
  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return;
    const show = active >= 0;
    gsap.to(box, {
      scale: show ? 1 : 0.6,
      opacity: show ? 1 : 0,
      duration: 0.45,
      ease: show ? EASE.pop : EASE.out,
    });
    if (!show) return;

    const W = 340;
    const H = 240;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const full = document.createElement("canvas");
    full.width = W * dpr;
    full.height = H * dpr;
    const fctx = full.getContext("2d");
    if (!fctx) return;
    fctx.scale(dpr, dpr);
    drawPoster(fctx, W, H, PROJECTS[active], active);

    const tiny = document.createElement("canvas");
    const tctx = tiny.getContext("2d");
    if (!tctx) return;

    const start = performance.now();
    const DUR = 420;
    cancelAnimationFrame(raf.current);
    const step = () => {
      const t = Math.min(1, (performance.now() - start) / DUR);
      const cells = Math.round(6 + t * t * 110); // 6 → 116 columns
      tiny.width = cells;
      tiny.height = Math.max(1, Math.round((cells * H) / W));
      tctx.imageSmoothingEnabled = true;
      tctx.drawImage(full, 0, 0, tiny.width, tiny.height);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(tiny, 0, 0, canvas.width, canvas.height);
      if (t < 1) raf.current = requestAnimationFrame(step);
      else {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(full, 0, 0);
      }
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [active]);

  if (isTouch() || reducedMotion()) return null;
  return (
    <div
      ref={boxRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-30 opacity-0"
      style={{ transform: "scale(0.6)" }}
    >
      <canvas ref={canvasRef} style={{ width: 340, height: 240 }} />
    </div>
  );
}

/** Full-screen case overlay. */
function CaseOverlay({ project, index, onClose }: { project: Project; index: number; onClose: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const posterRef = useRef<HTMLCanvasElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    getLenis()?.stop();
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    gsap.fromTo(
      root,
      { clipPath: "inset(100% 0 0 0)" },
      { clipPath: "inset(0% 0 0 0)", duration: 0.65, ease: EASE.inOut },
    );
    gsap.fromTo(
      root.querySelectorAll(".case-in"),
      { y: 36, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.8, ease: EASE.out, stagger: 0.07, delay: 0.35 },
    );

    const canvas = posterRef.current;
    if (canvas) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = canvas.clientWidth || 640;
      const H = canvas.clientHeight || 420;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.scale(dpr, dpr);
        drawPoster(ctx, W, H, project, index);
      }
    }

    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      getLenis()?.start();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project]);

  const close = () => {
    const root = rootRef.current;
    if (!root) return onClose();
    gsap.to(root, {
      clipPath: "inset(0 0 100% 0)",
      duration: 0.5,
      ease: EASE.inOut,
      onComplete: onClose,
    });
  };

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={project.title}
      className="fixed inset-0 z-[70] overflow-y-auto bg-paper"
      style={{ clipPath: "inset(100% 0 0 0)" }}
    >
      <div className="mx-auto max-w-5xl px-5 py-20 md:px-8">
        <div className="case-in flex items-center justify-between">
          <p className="t-num text-ash">
            {String(index + 1).padStart(2, "0")} / {String(PROJECTS.length).padStart(2, "0")}
          </p>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            className="t-label group rounded-full border border-ink/40 px-4 py-2 hover:bg-ink hover:text-paper"
          >
            <LabelRoll>close — esc</LabelRoll>
          </button>
        </div>
        <h3 className="case-in t-display mt-10 lowercase">{project.title}</h3>
        <div className="case-in t-label mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-ash">
          <span>{project.year}</span>
          <span>{project.role}</span>
          <span className={`rounded-full px-3 py-1 ${STATUS_STYLE[project.status]}`}>
            {project.status}
          </span>
        </div>
        <canvas
          ref={posterRef}
          className="case-in mt-10 block w-full"
          style={{ aspectRatio: "16/10" }}
        />
        <p className="case-in t-sub mt-10 max-w-2xl text-ink/90">{project.blurb}</p>
        <div className="case-in t-label mt-6 flex flex-wrap gap-2">
          {project.stack.map((s) => (
            <span key={s} className="rounded-full border border-ink/25 px-3 py-1 text-ash">
              {s}
            </span>
          ))}
        </div>
        <div className="case-in mt-12">
          {project.link ? (
            <a
              href={project.link}
              target="_blank"
              rel="noreferrer"
              className="t-label group inline-block rounded-full bg-ink px-6 py-3 text-paper"
              data-cursor="open"
            >
              <LabelRoll>visit live ↗</LabelRoll>
            </a>
          ) : (
            <span className="t-label inline-block rounded-full border border-ash/40 px-6 py-3 text-ash">
              live link — coming soon
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function Work() {
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(-1);

  const ref = useGsap<HTMLElement>(({ root }) => {
    if (reducedMotion()) return;
    const rows = gsap.utils.toArray<HTMLElement>(root.querySelectorAll(".work-row"));
    gsap.set(rows, { y: 36, opacity: 0 });
    ScrollTrigger.batch(rows, {
      start: "top 90%",
      once: true,
      onEnter: (batch) =>
        gsap.to(batch, { y: 0, opacity: 1, duration: 0.9, ease: EASE.out, stagger: 0.07 }),
    });
  }, []);

  return (
    <section id="work" ref={ref} className="relative bg-paper px-5 py-24 md:px-8 md:py-32">
      <div className="t-label flex items-center gap-3 text-ash">
        <span className="lime-dot" style={{ width: 6, height: 6 }} />
        <span>01 — selected work</span>
      </div>
      <div className="hairline mt-4" />
      <ul className="mt-2" onPointerLeave={() => setActive(-1)}>
        {PROJECTS.map((p, i) => (
          <li key={p.id} className="work-row">
            <button
              type="button"
              className="group flex w-full flex-wrap items-baseline gap-x-6 gap-y-1 border-b border-ink/15 py-6 text-left md:py-7"
              onPointerEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => setOpen(i)}
              data-cursor="view"
            >
              <span className="t-num w-8 text-ash">{String(i + 1).padStart(2, "0")}</span>
              <span className="t-heading lowercase transition-transform duration-500 group-hover:translate-x-2">
                {p.title}
              </span>
              <span className="ml-auto flex items-center gap-4">
                <span className="t-label hidden text-ash md:block">{p.role}</span>
                <span className={`t-label rounded-full px-3 py-1 ${STATUS_STYLE[p.status]}`}>
                  {p.status === "live" && (
                    <span className="mr-1.5 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-ink align-middle" />
                  )}
                  {p.status}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <Preview active={open >= 0 ? -1 : active} />
      {open >= 0 && (
        <CaseOverlay project={PROJECTS[open]} index={open} onClose={() => setOpen(-1)} />
      )}
    </section>
  );
}
