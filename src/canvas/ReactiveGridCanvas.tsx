import { useLayoutEffect, useRef } from "react";
import { ReactiveGrid } from "./ReactiveGrid";

/** React shell for the ReactiveGrid canvas; fills its parent. */
export function ReactiveGridCanvas({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const grid = new ReactiveGrid(canvas);
    return () => grid.destroy();
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`absolute inset-0 h-full w-full ${className ?? ""}`}
    />
  );
}
