/** Page-space offsets of an element, as the layout defines them (CSS transforms are ignored). */
export function pageTop(el: HTMLElement): number {
  let y = 0;
  let n: HTMLElement | null = el;
  while (n) {
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return y;
}
export function pageLeft(el: HTMLElement): number {
  let x = 0;
  let n: HTMLElement | null = el;
  while (n) {
    x += n.offsetLeft;
    n = n.offsetParent as HTMLElement | null;
  }
  return x;
}
