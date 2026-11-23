import { useState, type FormEvent } from "react";
import { companionBus } from "../lib/companionBus";
import { LabelRoll } from "../motion/LabelRoll";
import { SITE } from "../data/site";

const TYPES = ["portfolio", "business", "e-commerce", "event", "landing page", "something else"];
const BUDGETS = ["< $300", "$300 – 800", "$800 – 2k", "$2k +", "let's talk"];
const DEADLINES = ["asap", "this month", "1–3 months", "flexible"];

type Status = "idle" | "sending" | "sent" | "error";
type Field = "name" | "contact" | "message" | "budget" | "deadline" | "refs";

/** The intake: everything on one screen — type cards, core fields, optional extras. */
export function RequestMode() {
  const [type, setType] = useState("");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [contactKind, setContactKind] = useState<"whatsapp" | "email">("whatsapp");
  const [message, setMessage] = useState("");
  const [budget, setBudget] = useState("");
  const [deadline, setDeadline] = useState("");
  const [refs, setRefs] = useState("");
  const [showExtras, setShowExtras] = useState(false);
  const [status, setStatus] = useState<Status>("idle");

  const focus = (field: Field | null) => () => companionBus.emit({ type: "focus", field });
  const typing = (len: number) => companionBus.emit({ type: "typing", length: len });

  const compose = () =>
    [
      `hi yves — i'd like a ${type || "website"}.`,
      `i'm ${name || "…"} (${contactKind}: ${contact || "…"}).`,
      message && `about it: ${message}`,
      budget && `budget: ${budget}`,
      deadline && `deadline: ${deadline}`,
      refs && `references: ${refs}`,
    ]
      .filter(Boolean)
      .join("\n");

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "sending") return;
    const data = new FormData(e.currentTarget);
    if ((data.get("company") as string)?.length) return; // honeypot

    setStatus("sending");
    companionBus.emit({ type: "send" });

    if (!SITE.web3formsKey) {
      window.setTimeout(() => {
        setStatus("sent");
        companionBus.emit({ type: "sent" });
      }, 1700);
      return;
    }
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: SITE.web3formsKey,
          subject: `noirgrid request — ${type || "website"}`,
          name,
          contact: `${contactKind}: ${contact}`,
          message: compose(),
          from_name: "noirgrid.com",
        }),
      });
      if (res.ok) {
        setStatus("sent");
        companionBus.emit({ type: "sent" });
      } else setStatus("error");
    } catch {
      setStatus("error");
    }
  };

  if (status === "sent")
    return (
      <div className="absolute inset-0 flex flex-col items-start justify-center px-5 md:px-10">
        <p className="t-heading lowercase text-paper">
          sent<span className="ml-1 inline-block h-2 w-2 rounded-full bg-lime" />
        </p>
        <p className="t-body mt-4 max-w-sm text-paper/70">
          your request is on its way — i'll reply within a day.
          {!SITE.web3formsKey && " (demo mode: not wired to an inbox yet.)"}
        </p>
        <button
          type="button"
          onClick={() => {
            setStatus("idle");
            companionBus.emit({ type: "focus", field: null });
          }}
          className="t-label group mt-8 rounded-full border border-paper/40 px-5 py-2.5 text-paper hover:bg-paper hover:text-ink"
        >
          <LabelRoll>send another</LabelRoll>
        </button>
      </div>
    );

  return (
    <div className="absolute inset-0 overflow-y-auto px-5 pb-24 pt-2 text-paper md:px-10 md:pb-10">
      <p className="t-label text-paper/60">request — tell me what we're making</p>

      <form className="mt-6 max-w-xl" onSubmit={onSubmit}>
        <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

        {/* 1 — type cards */}
        <fieldset>
          <legend className="t-label mb-3 text-paper/80">what kind of website?</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setType(t);
                  companionBus.emit({ type: "select", what: t });
                }}
                aria-pressed={type === t}
                className={`t-label border px-3 py-3 text-left transition-colors duration-300 ${
                  type === t
                    ? "border-lime bg-lime text-ink"
                    : "border-paper/25 text-paper/80 hover:border-paper/60"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </fieldset>

        {/* 2 — core fields */}
        <div className="mt-8 grid grid-cols-1 gap-7 sm:grid-cols-2">
          <div className="field">
            <label htmlFor="r-name" className="t-label text-paper/80">your name</label>
            <input
              id="r-name" name="name" type="text" required autoComplete="name" value={name}
              onFocus={focus("name")} onBlur={focus(null)}
              onInput={(e) => { setName(e.currentTarget.value); typing(e.currentTarget.value.length); }}
            />
          </div>
          <div className="field">
            <label htmlFor="r-contact" className="t-label flex items-center gap-3 text-paper/80">
              <span>reach you on</span>
              {(["whatsapp", "email"] as const).map((k) => (
                <button
                  key={k} type="button" onClick={() => setContactKind(k)}
                  className={`rounded-full px-2 py-0.5 transition-colors ${
                    contactKind === k ? "bg-paper/90 text-ink" : "text-paper/50 hover:text-paper"
                  }`}
                >
                  {k}
                </button>
              ))}
            </label>
            <input
              id="r-contact" name="contact" required value={contact}
              type={contactKind === "email" ? "email" : "tel"}
              placeholder={contactKind === "email" ? "you@…" : "+250 …"}
              autoComplete={contactKind === "email" ? "email" : "tel"}
              onFocus={focus("contact")} onBlur={focus(null)}
              onInput={(e) => { setContact(e.currentTarget.value); typing(e.currentTarget.value.length); }}
            />
          </div>
        </div>

        {/* 3 — message */}
        <div className="field mt-7">
          <label htmlFor="r-msg" className="t-label text-paper/80">tell me about it</label>
          <textarea
            id="r-msg" name="message" rows={3} required value={message}
            onFocus={focus("message")} onBlur={focus(null)}
            onInput={(e) => { setMessage(e.currentTarget.value); typing(e.currentTarget.value.length); }}
          />
        </div>

        {/* 4 — optional extras */}
        {!showExtras ? (
          <button
            type="button"
            onClick={() => setShowExtras(true)}
            className="t-label mt-6 text-paper/60 underline-offset-4 hover:text-paper hover:underline"
          >
            + add budget · deadline · references (optional)
          </button>
        ) : (
          <div className="mt-7 space-y-6 border-l border-paper/20 pl-4">
            <div onFocus={focus("budget")}>
              <p className="t-label mb-2 text-paper/60">budget — optional</p>
              <div className="flex flex-wrap gap-2">
                {BUDGETS.map((b) => (
                  <button
                    key={b} type="button"
                    onClick={() => { setBudget(budget === b ? "" : b); companionBus.emit({ type: "focus", field: "budget" }); }}
                    aria-pressed={budget === b}
                    className={`t-label rounded-full border px-3 py-1.5 transition-colors ${
                      budget === b ? "border-lime bg-lime text-ink" : "border-paper/25 text-paper/70 hover:border-paper/60"
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="t-label mb-2 text-paper/60">deadline — optional</p>
              <div className="flex flex-wrap gap-2">
                {DEADLINES.map((d) => (
                  <button
                    key={d} type="button"
                    onClick={() => { setDeadline(deadline === d ? "" : d); companionBus.emit({ type: "focus", field: "deadline" }); }}
                    aria-pressed={deadline === d}
                    className={`t-label rounded-full border px-3 py-1.5 transition-colors ${
                      deadline === d ? "border-lime bg-lime text-ink" : "border-paper/25 text-paper/70 hover:border-paper/60"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <label htmlFor="r-refs" className="t-label text-paper/60">sites you like — optional</label>
              <input
                id="r-refs" name="refs" type="text" placeholder="links, separated by commas" value={refs}
                onFocus={focus("refs")} onBlur={focus(null)}
                onInput={(e) => setRefs(e.currentTarget.value)}
              />
            </div>
          </div>
        )}

        {/* send */}
        <div className="mt-9 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={status === "sending"}
            className="t-label group rounded-full bg-lime px-6 py-3 text-ink disabled:opacity-60"
            data-cursor="send"
          >
            <LabelRoll>{status === "sending" ? "sending…" : "send it →"}</LabelRoll>
          </button>
          {SITE.whatsappNumber ? (
            <a
              href={`https://wa.me/${SITE.whatsappNumber}?text=${encodeURIComponent(compose())}`}
              target="_blank"
              rel="noreferrer"
              className="t-label group rounded-full border border-paper/40 px-6 py-3 text-paper hover:bg-paper hover:text-ink"
            >
              <LabelRoll>or open in whatsapp ↗</LabelRoll>
            </a>
          ) : (
            <span className="t-label rounded-full border border-paper/20 px-6 py-3 text-paper/40">
              whatsapp — soon
            </span>
          )}
        </div>
        {status === "error" && (
          <p className="t-num mt-4 text-paper" role="alert">
            something broke — try whatsapp instead.
          </p>
        )}
      </form>
    </div>
  );
}
