import type { ReactNode } from "react";

/**
 * Hover label roll: two stacked copies in an overflow-hidden box;
 * hovering the nearest `.group` rolls both up. Pure CSS (see global.css).
 */
export function LabelRoll({ children }: { children: ReactNode }) {
  return (
    <span className="roll">
      <span className="roll-a">{children}</span>
      <span className="roll-b" aria-hidden="true">
        {children}
      </span>
    </span>
  );
}
