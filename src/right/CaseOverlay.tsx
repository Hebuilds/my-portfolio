import { useEffect, useRef } from "react";
import { PROJECTS, type Project } from "../data/projects";
import { drawPoster } from "../canvas/poster";
import { gsap, EASE, getLenis } from "../lib/motion";
import { LabelRoll } from "../motion/LabelRoll";

export const STATUS_STYLE: Record<Project["status"], string> = {
  live: "bg-lime text-ink",
  case: "border border-ink/35 text-ink",
  lab: "border border-ash/40 text-ash",
};

/** Full-screen case view for one project (clip-reveals over everything). */
export function CaseOverlay({
  project,
  index,
  onClose,
}: {
  project: Project;
  index: number;
  onClose: () => void;
}) {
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
      className="absolute inset-0 z-50 overflow-y-auto bg-paper text-ink"
      style={{ clipPath: "inset(100% 0 0 0)" }}
    >
      <div className="mx-auto max-w-5xl px-5 py-10 md:px-8">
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
