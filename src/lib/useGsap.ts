import { useLayoutEffect, useRef } from "react";
import { gsap } from "./motion";

/** Runs the setup inside a gsap.context scoped to the returned ref; reverts on unmount. */
export function useGsap<T extends HTMLElement>(
  setup: (self: { root: T }) => void | (() => void),
  deps: unknown[] = [],
) {
  const rootRef = useRef<T>(null);
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let cleanup: void | (() => void);
    const ctx = gsap.context(() => {
      cleanup = setup({ root });
    }, root);
    return () => {
      cleanup?.();
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return rootRef;
}
