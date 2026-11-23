type NMarkProps = {
  className?: string;
  /** stroke/fill for the two ink shapes; lime triangle stays lime */
  ink?: string;
  lime?: string;
  /** optional: expose shape parts for animation via CSS classes */
  partClass?: { bar?: string; tri?: string; limeTri?: string };
};

/** The Noirgrid N-mark as inline SVG — 3 shapes: bar, ink triangle, lime triangle. */
export function NMark({
  className,
  ink = "currentColor",
  lime = "#A6D800",
  partClass,
}: NMarkProps) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <line
        className={partClass?.bar}
        x1="22"
        y1="16"
        x2="78"
        y2="84"
        stroke={ink}
        strokeWidth="22"
        strokeLinecap="round"
      />
      <path
        className={partClass?.tri}
        d="M8 66 L8 92 L32 92 Z"
        fill={ink}
        stroke={ink}
        strokeWidth="7"
        strokeLinejoin="round"
      />
      <path
        className={partClass?.limeTri}
        d="M67 8 L93 8 L93 34 Z"
        fill={lime}
        stroke={lime}
        strokeWidth="7"
        strokeLinejoin="round"
      />
    </svg>
  );
}
