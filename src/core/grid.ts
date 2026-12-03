/**
 * The page grid in pixels, read from the CSS so script and layout always agree:
 * 12 columns between the gutters (4 on phones), separated by a fixed gap.
 */
export const grid = {
  W: 1,
  gutter: 72,
  gap: 24,
  cols: 12,
  colW: 80,
  measure() {
    const probe = document.querySelector<HTMLElement>('.gridprobe');
    this.W = document.documentElement.clientWidth;
    this.gutter = probe?.offsetWidth || Math.min(72, Math.max(20, this.W * 0.05));
    this.gap = probe?.offsetHeight || 24;
    this.cols = this.W <= 860 ? 4 : 12;
    this.colW = (this.W - 2 * this.gutter - (this.cols - 1) * this.gap) / this.cols;
    return this;
  },
  /** x of grid line k: 0 = left content edge, cols = right content edge, between = centre of the gap */
  x(k: number) {
    if (k <= 0) return this.gutter + k * (this.colW + this.gap);
    if (k >= this.cols) return this.W - this.gutter + (k - this.cols) * (this.colW + this.gap);
    const i = Math.floor(k);
    const f = k - i;
    const at = (n: number) => (n === 0 ? this.gutter : this.gutter + n * (this.colW + this.gap) - this.gap / 2);
    return at(i) + (at(i + 1) - at(i)) * f;
  },
  /** every grid line, left to right */
  lines() {
    const out: number[] = [];
    for (let k = 0; k <= this.cols; k++) out.push(this.x(k));
    return out;
  },
};
