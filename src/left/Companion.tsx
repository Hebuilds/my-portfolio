import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap, EASE, reducedMotion } from "../lib/motion";
import { companionBus, type CompanionEvent, type Mode } from "../lib/companionBus";

/* ---------------- work layer: index + meta of the focused project ---------------- */

type ProjectInfo = Extract<CompanionEvent, { type: "project" }>;

function WorkLayer() {
  const [p, setP] = useState<ProjectInfo | null>(null);
  useEffect(
    () =>
      companionBus.on((e) => {
        if (e.type === "project") setP(e);
      }),
    [],
  );
  return (
    <div className="text-center">
      <div className="t-display tabular-nums text-ink">
        {p ? String(p.index + 1).padStart(2, "0") : "01"}
        <span className="text-ash/60">/{p ? String(p.total).padStart(2, "0") : "08"}</span>
      </div>
      <div className="t-label mt-2 flex items-center justify-center gap-3 text-ash">
        <span>{p?.year ?? "2025–26"}</span>
        <span className="lime-dot" style={{ width: 5, height: 5 }} />
        <span>{p?.role ?? "design · development"}</span>
      </div>
    </div>
  );
}

/* ---------------- about layer: endless vertical verb loop ---------------- */

const VERBS = ["design", "development", "motion", "webgl", "branding", "care"];

function AboutLayer() {
  return (
    <div className="relative mx-auto h-40 w-full max-w-[260px] overflow-hidden" aria-hidden="true">
      <div className="vloop">
        {[0, 1].map((copy) => (
          <div key={copy}>
            {VERBS.map((v) => (
              <div key={v} className="t-heading py-1 text-center lowercase text-ink/80">
                {v}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-paper to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-paper to-transparent" />
    </div>
  );
}

/* ---------------- request layer: the N-mark wakes up ---------------- */

const PUPIL: Record<string, { x: number; y: number }> = {
  name: { x: 2.4, y: -0.4 },
  contact: { x: 2.4, y: 1 },
  message: { x: 2, y: 1.6 },
  budget: { x: 1.6, y: 1 },
  deadline: { x: 2, y: 0.4 },
  refs: { x: 3, y: 0 },
};

function CharacterLayer() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [caption, setCaption] = useState("it's listening — go on");

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const mark = root.querySelector<SVGSVGElement>(".ch-mark");
    const pupils = root.querySelectorAll<SVGCircleElement>(".ch-pupil");
    const eyes = root.querySelectorAll<SVGGElement>(".ch-eye");
    const limeEye = root.querySelector<SVGGElement>(".ch-eye-lime");
    if (!mark || pupils.length === 0) return;
    if (reducedMotion()) return;

    const ctx = gsap.context(() => {
      const px = gsap.quickTo(pupils, "x", { duration: 0.3, ease: "power3" });
      const py = gsap.quickTo(pupils, "y", { duration: 0.3, ease: "power3" });

      // gentle bob
      gsap.to(mark, { y: 5, duration: 2.6, yoyo: true, repeat: -1, ease: "sine.inOut" });

      // blink loop
      const blink = () => {
        gsap.to(eyes, {
          scaleY: 0.08,
          duration: 0.07,
          yoyo: true,
          repeat: 1,
          transformOrigin: "50% 50%",
          onComplete: schedule,
        });
      };
      const schedule = () => {
        gsap.delayedCall(2 + Math.random() * 3, blink);
      };
      schedule();

      const off = companionBus.on((e) => {
        switch (e.type) {
          case "focus": {
            if (!e.field) {
              px(0);
              py(0);
              gsap.to(eyes, { scaleY: 1, duration: 0.25 });
              setCaption("it's listening — go on");
              break;
            }
            const t = PUPIL[e.field] ?? { x: 2, y: 0 };
            px(t.x);
            py(t.y);
            gsap.to(eyes, { scaleY: e.field === "budget" ? 0.55 : 1, duration: 0.3 });
            gsap.to(mark, { rotate: e.field === "refs" ? 5 : 0, duration: 0.4, ease: EASE.out });
            setCaption(
              e.field === "budget"
                ? "no pressure — it's optional"
                : e.field === "refs"
                  ? "ooh, show me"
                  : "it's watching you type",
            );
            break;
          }
          case "typing":
            gsap.fromTo(pupils, { x: 2.8 }, { x: 2, duration: 0.18, ease: "power2.out", overwrite: "auto" });
            break;
          case "select":
            gsap.fromTo(mark, { y: 0 }, { y: -10, duration: 0.18, yoyo: true, repeat: 1, ease: "power2.out" });
            setCaption(`${e.what} — good choice`);
            break;
          case "send": {
            setCaption("delivering…");
            const tl = gsap.timeline();
            tl.to(mark, { rotate: -8, scale: 0.94, duration: 0.22, ease: EASE.inOut })
              .to(mark, { x: 320, y: -320, rotate: 40, duration: 0.55, ease: "power2.in" })
              .set(mark, { x: -260, y: 220, rotate: -20 })
              .to(mark, { x: 0, y: 0, rotate: 0, scale: 1, duration: 0.8, ease: EASE.out, delay: 0.5 });
            break;
          }
          case "sent":
            setCaption("sent — i'll reply soon");
            if (limeEye)
              gsap.to(limeEye, { scaleY: 0.08, duration: 0.12, yoyo: true, repeat: 1, delay: 0.2, transformOrigin: "50% 50%" });
            break;
        }
      });
      return () => off();
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="text-center">
      <svg viewBox="0 0 100 100" className="ch-mark mx-auto w-36 will-change-transform" aria-hidden="true">
        <line x1="22" y1="16" x2="78" y2="84" stroke="#0B0D12" strokeWidth="22" strokeLinecap="round" />
        <path d="M8 66 L8 92 L32 92 Z" fill="#0B0D12" stroke="#0B0D12" strokeWidth="7" strokeLinejoin="round" />
        <path d="M67 8 L93 8 L93 34 Z" fill="#A6D800" stroke="#A6D800" strokeWidth="7" strokeLinejoin="round" />
        <g className="ch-eye" style={{ transformBox: "fill-box" }}>
          <circle cx="16.5" cy="80" r="5" fill="#F4F5F1" />
          <circle className="ch-pupil" cx="16.5" cy="80" r="2.3" fill="#0B0D12" />
        </g>
        <g className="ch-eye ch-eye-lime" style={{ transformBox: "fill-box" }}>
          <circle cx="84" cy="19.5" r="5" fill="#F4F5F1" />
          <circle className="ch-pupil" cx="84" cy="19.5" r="2.3" fill="#0B0D12" />
        </g>
      </svg>
      <p className="t-label mt-4 text-ash" role="status">
        {caption}
      </p>
    </div>
  );
}

/* ---------------- the layer switcher ---------------- */

export function Companion({ mode }: { mode: Mode }) {
  return (
    <div key={mode} className="stage-enter flex min-h-44 items-center justify-center">
      {mode === "work" && <WorkLayer />}
      {mode === "about" && <AboutLayer />}
      {mode === "request" && <CharacterLayer />}
    </div>
  );
}
