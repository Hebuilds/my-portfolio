import { useEffect, useRef, useState, type FormEvent } from "react";
import { ReactiveGridCanvas } from "../canvas/ReactiveGridCanvas";
import { gridBus } from "../lib/gridBus";
import { messageDraft } from "../lib/draft";
import { MaskLines } from "../motion/MaskLines";
import { LabelRoll } from "../motion/LabelRoll";
import { SITE } from "../data/site";

type Status = "idle" | "sending" | "sent" | "error";

/** The split returns: real form on the desk, the grid celebrates the send. */
export function Contact() {
  const [status, setStatus] = useState<Status>("idle");
  const msgRef = useRef<HTMLTextAreaElement>(null);

  // carry the hero quick-message into the textarea
  useEffect(() => {
    const apply = (v: string) => {
      if (msgRef.current && !msgRef.current.value) msgRef.current.value = v;
    };
    apply(messageDraft.get());
    return messageDraft.on(apply);
  }, []);

  const excite = (amount: number) => () => gridBus.emit({ type: "excite", amount });
  const calm = () => gridBus.emit({ type: "calm" });

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "sending") return;
    const form = e.currentTarget;
    const data = new FormData(form);
    if ((data.get("company") as string)?.length) return; // honeypot

    setStatus("sending");
    gridBus.emit({ type: "send" });

    if (!SITE.web3formsKey) {
      // demo mode until the access key is configured
      window.setTimeout(() => setStatus("sent"), 1600);
      return;
    }
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: SITE.web3formsKey,
          name: data.get("name"),
          email: data.get("email"),
          message: data.get("message"),
          from_name: "noirgrid.com",
        }),
      });
      setStatus(res.ok ? "sent" : "error");
      if (res.ok) form.reset();
    } catch {
      setStatus("error");
    }
  };

  return (
    <section id="contact" className="flex flex-col md:min-h-svh md:flex-row" aria-label="contact">
      {/* ---- the desk ---- */}
      <div className="flex flex-1 flex-col justify-center px-5 py-24 md:w-1/2 md:px-10">
        <div className="t-label flex items-center gap-3 text-ash">
          <span className="lime-dot" style={{ width: 6, height: 6 }} />
          <span>04 — contact</span>
        </div>
        <MaskLines
          as="h2"
          className="t-heading mt-8 lowercase"
          lines={["seen enough?", "let's build yours."]}
        />
        {status === "sent" ? (
          <div className="mt-10" role="status">
            <p className="t-sub lowercase">
              sent<span className="inline-block h-[0.14em] w-[0.14em] rounded-full bg-lime" /> — the grid
              delivered it. i'll reply soon.
            </p>
            {!SITE.web3formsKey && (
              <p className="t-num mt-3 text-ash">
                (demo mode — the form isn't wired to an inbox yet)
              </p>
            )}
            <button
              type="button"
              className="t-label group mt-8 rounded-full border border-ink/40 px-5 py-2.5 hover:bg-ink hover:text-paper"
              onClick={() => {
                setStatus("idle");
                gridBus.emit({ type: "reset" });
              }}
            >
              <LabelRoll>send another</LabelRoll>
            </button>
          </div>
        ) : (
          <form className="mt-10 max-w-md" onSubmit={onSubmit}>
            <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
            <div className="field">
              <label htmlFor="c-name" className="t-label text-ash">name</label>
              <input id="c-name" name="name" type="text" required autoComplete="name"
                onFocus={excite(0.5)} onBlur={calm} onInput={excite(0.85)} />
            </div>
            <div className="field mt-7">
              <label htmlFor="c-email" className="t-label text-ash">email</label>
              <input id="c-email" name="email" type="email" required autoComplete="email"
                onFocus={excite(0.5)} onBlur={calm} onInput={excite(0.85)} />
            </div>
            <div className="field mt-7">
              <label htmlFor="c-msg" className="t-label text-ash">what are we making?</label>
              <textarea id="c-msg" name="message" rows={4} required ref={msgRef}
                onFocus={excite(0.6)} onBlur={calm} onInput={excite(0.95)} />
            </div>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={status === "sending"}
                className="t-label group rounded-full bg-ink px-6 py-3 text-paper disabled:opacity-60"
                data-cursor="send"
              >
                <LabelRoll>{status === "sending" ? "sending…" : "send it →"}</LabelRoll>
              </button>
              {SITE.whatsappNumber ? (
                <a
                  href={`https://wa.me/${SITE.whatsappNumber}?text=${encodeURIComponent("hi yves — saw noirgrid, let's talk.")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="t-label group rounded-full border border-ink/40 px-6 py-3 hover:bg-ink hover:text-paper"
                >
                  <LabelRoll>whatsapp ↗</LabelRoll>
                </a>
              ) : (
                <span className="t-label rounded-full border border-ash/30 px-6 py-3 text-ash/70">
                  whatsapp — soon
                </span>
              )}
            </div>
            {status === "error" && (
              <p className="t-num mt-4 text-ink" role="alert">
                something broke — try whatsapp or email instead.
              </p>
            )}
          </form>
        )}
      </div>

      {/* ---- the grid, listening ---- */}
      <div className="on-ink relative h-[36svh] overflow-hidden bg-ink md:h-auto md:w-1/2">
        <ReactiveGridCanvas />
        <p className="t-label pointer-events-none absolute bottom-5 left-5 text-paper/50">
          it's listening — type and watch
        </p>
      </div>
    </section>
  );
}
