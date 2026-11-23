import { useLayoutEffect, useRef } from "react";
import { isTouch, reducedMotion } from "../lib/motion";

type Square = { x: number; y: number; life: number; size: number; lime: boolean };

/** Canvas overlay: the pointer drops a trail of small ink/lime squares that fade. */
export function PixelTrail({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    if (isTouch() || reducedMotion()) return;
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const squares: Square[] = [];
    let raf = 0;
    let running = false;
    let lastX = -1;
    let lastY = -1;

    const resize = () => {
      canvas.width = parent.clientWidth * dpr;
      canvas.height = parent.clientHeight * dpr;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(parent);

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = squares.length - 1; i >= 0; i--) {
        const s = squares[i];
        s.life -= 0.035;
        if (s.life <= 0) {
          squares.splice(i, 1);
          continue;
        }
        const sz = s.size * s.life * dpr;
        ctx.fillStyle = s.lime
          ? `rgba(166,216,0,${s.life})`
          : `rgba(11,13,18,${s.life * 0.85})`;
        ctx.fillRect(s.x * dpr - sz / 2, s.y * dpr - sz / 2, sz, sz);
      }
      if (squares.length > 0) raf = requestAnimationFrame(tick);
      else running = false;
    };

    const onMove = (e: PointerEvent) => {
      const rect = parent.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (Math.hypot(x - lastX, y - lastY) < 26) return;
      lastX = x;
      lastY = y;
      squares.push({
        x,
        y,
        life: 1,
        size: 10 + Math.random() * 14,
        lime: Math.random() < 0.3,
      });
      if (squares.length > 80) squares.shift();
      if (!running) {
        running = true;
        raf = requestAnimationFrame(tick);
      }
    };

    parent.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      parent.removeEventListener("pointermove", onMove);
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  if (isTouch() || reducedMotion()) return null;
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className ?? ""}`}
    />
  );
}
