/** Tiny event bus: the desk (left panel) talks, the grid canvas listens. */

export type GridEvent =
  | { type: "excite"; amount: number } // 0..1 — field focus, typing
  | { type: "calm" }
  | { type: "pulse"; strength?: number } // button hover: one heartbeat
  | { type: "send" } // form submitted: stream away + reform
  | { type: "reset" };

type Listener = (e: GridEvent) => void;

const listeners = new Set<Listener>();

export const gridBus = {
  on(fn: Listener): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  emit(e: GridEvent) {
    for (const fn of listeners) fn(e);
  },
};
