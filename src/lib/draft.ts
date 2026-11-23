/** Carries the hero quick-message down to the contact form. */
let draft = "";
const subs = new Set<(v: string) => void>();

export const messageDraft = {
  get: () => draft,
  set(v: string) {
    draft = v;
    for (const fn of subs) fn(v);
  },
  on(fn: (v: string) => void): () => void {
    subs.add(fn);
    return () => {
      subs.delete(fn);
    };
  },
};
