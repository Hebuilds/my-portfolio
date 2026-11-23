/** The stage (right pane) talks; the instrument (left pane) listens. */

export type Mode = "work" | "about" | "request";

export type CompanionEvent =
  | { type: "mode"; mode: Mode }
  | {
      type: "project";
      index: number;
      total: number;
      title: string;
      year: string;
      status: string;
      role: string;
      flip?: boolean;
    }
  | { type: "focus"; field: "name" | "contact" | "message" | "budget" | "deadline" | "refs" | null }
  | { type: "typing"; length: number }
  | { type: "select"; what: string }
  | { type: "send" }
  | { type: "sent" };

type Listener = (e: CompanionEvent) => void;
const listeners = new Set<Listener>();

export const companionBus = {
  on(fn: Listener): () => void {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  emit(e: CompanionEvent) {
    for (const fn of listeners) fn(e);
  },
};

export const MODES: Mode[] = ["work", "about", "request"];

export const modeFromHash = (): Mode => {
  const h = window.location.hash.slice(1);
  return (MODES as string[]).includes(h) ? (h as Mode) : "work";
};
