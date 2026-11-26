/** One shared pointer state, in CSS pixels, fed by mouse and touch alike. */

export const pointer = {
  x: -9999,
  y: -9999,
  /** movement since the last frame, CSS px */
  dx: 0,
  dy: 0,
  /** smoothed speed, px/frame */
  speed: 0,
  active: false,
  down: false,
  _px: -9999,
  _py: -9999,
  _fresh: true,
};

function move(x: number, y: number) {
  pointer.x = x;
  pointer.y = y;
  pointer.active = true;
  if (pointer._fresh) {
    pointer._px = x;
    pointer._py = y;
    pointer._fresh = false;
  }
}

window.addEventListener('pointermove', (e) => move(e.clientX, e.clientY), { passive: true });
window.addEventListener(
  'pointerdown',
  (e) => {
    pointer.down = true;
    if (e.pointerType !== 'mouse') pointer._fresh = true;
    move(e.clientX, e.clientY);
  },
  { passive: true },
);
window.addEventListener('pointerup', () => (pointer.down = false), { passive: true });
window.addEventListener(
  'touchmove',
  (e) => {
    const t = e.touches[0];
    if (t) move(t.clientX, t.clientY);
  },
  { passive: true },
);
document.addEventListener('pointerleave', () => {
  pointer.active = false;
  pointer._fresh = true;
});

/** Call once per frame, before anything reads dx/dy. */
export function tickPointer() {
  pointer.dx = pointer.x - pointer._px;
  pointer.dy = pointer.y - pointer._py;
  pointer._px = pointer.x;
  pointer._py = pointer.y;
  const s = Math.hypot(pointer.dx, pointer.dy);
  pointer.speed += (s - pointer.speed) * 0.2;
}
