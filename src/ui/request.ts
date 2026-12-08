import { esc } from '../core/env';
import { play } from '../core/sound';
import { budgets, services, site } from '../site';

/**
 * The intake form (it lives in the booking sheet).
 *
 * Primary action: compose the request as a WhatsApp message to the studio
 * (wa.me) — the visitor reviews it in WhatsApp and presses send themselves.
 * When `site.web3formsKey` is set, the same request is also posted to
 * Web3Forms, which delivers it by email.
 */

interface Brief {
  type: string;
  name: string;
  contact: string;
  message: string;
  budget: string;
  deadline: string;
  links: string;
}

export function composeMessage(b: Brief): string {
  const lines = [`Hello ${site.name}, I'd like to request a website.`, '', `Website type: ${b.type}`, `Name: ${b.name}`, `Reach me on: ${b.contact}`];
  if (b.budget) lines.push(`Budget: ${b.budget}`);
  if (b.deadline) lines.push(`Deadline: ${b.deadline}`);
  if (b.links) lines.push(`References: ${b.links.replace(/\s*\n\s*/g, ', ')}`);
  lines.push('', b.message);
  return lines.join('\n');
}

export const whatsappLink = (text: string) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;

export function initRequest() {
  const form = document.querySelector<HTMLFormElement>('[data-request]');
  if (!form) return;

  // ---- choices come from src/site.ts ----
  const types = form.querySelector<HTMLElement>('[data-types]')!;
  types.innerHTML = [...services.map((s) => ({ id: s.id, title: s.title })), { id: 'other', title: 'Something else' }]
    .map(
      (s) => `<label class="chip"><input type="radio" name="type" value="${esc(s.title)}" data-id="${esc(s.id)}" required /><span>${esc(s.title)}</span></label>`,
    )
    .join('');
  const budgetBox = form.querySelector<HTMLElement>('[data-budgets]')!;
  budgetBox.innerHTML = budgets
    .map((b) => `<label class="chip chip--sm"><input type="radio" name="budget" value="${esc(b)}" /><span>${esc(b)}</span></label>`)
    .join('');

  const status = form.querySelector<HTMLElement>('[data-status]')!;
  const after = form.querySelector<HTMLElement>('[data-after]')!;
  const again = form.querySelector<HTMLAnchorElement>('[data-again]')!;
  const copy = form.querySelector<HTMLButtonElement>('[data-copy]')!;
  let lastMessage = '';
  const waBtn = form.querySelector<HTMLButtonElement>('[data-send="whatsapp"]')!;
  const mailBtn = form.querySelector<HTMLButtonElement>('[data-send="email"]')!;
  const hasMail = !!site.web3formsKey;
  mailBtn.hidden = !hasMail;
  if (!site.whatsapp) waBtn.hidden = true;

  // ---- direct lines for people who would rather not fill a form ----
  document.querySelectorAll<HTMLAnchorElement>('[data-wa]').forEach((a) => {
    if (!site.whatsapp) return void (a.hidden = true);
    a.href = whatsappLink(`Hello ${site.name}, I'd like to talk about a website.`);
    a.target = '_blank';
    a.rel = 'noopener';
  });
  document.querySelectorAll<HTMLAnchorElement>('[data-mail]').forEach((a) => {
    if (!site.email) return void (a.hidden = true);
    a.href = `mailto:${site.email}`;
    a.textContent = site.email;
  });
  document.querySelectorAll<HTMLElement>('[data-phone]').forEach((el) => (el.textContent = site.whatsappDisplay));
  // "review us on Google" links
  const review = site.google.review;
  document.querySelectorAll<HTMLAnchorElement>('[data-google-review]').forEach((a) => (review ? (a.href = review) : (a.hidden = true)));

  // ---- a service row or menu link can pre-select the website type ----
  const pick = (id: string) => {
    const input = types.querySelector<HTMLInputElement>(`input[data-id="${id}"]`);
    if (input) input.checked = true;
  };
  // a service sticker opens the sheet with its kind of website already chosen
  window.addEventListener('book:pick', (e) => pick((e as CustomEvent<string>).detail));

  // ---- what the visitor typed survives closing the sheet or reloading, until the tab closes ----
  const KEEP = 'ng-brief';
  const fields = ['type', 'name', 'contact', 'message', 'budget', 'deadline', 'links'];
  const save = () => {
    const d = new FormData(form);
    const kept: Record<string, string> = {};
    for (const k of fields) kept[k] = String(d.get(k) ?? '');
    try {
      sessionStorage.setItem(KEEP, JSON.stringify(kept));
    } catch {
      /* private browsing: nothing kept, nothing lost */
    }
  };
  try {
    const kept = JSON.parse(sessionStorage.getItem(KEEP) ?? 'null') as Record<string, string> | null;
    if (kept)
      for (const k of fields) {
        const v = kept[k];
        if (!v) continue;
        const radio = form.querySelector<HTMLInputElement>(`input[type="radio"][name="${k}"][value="${CSS.escape(v)}"]`);
        if (radio) radio.checked = true;
        const box = form.querySelector<HTMLInputElement | HTMLTextAreaElement>(`input[type="text"][name="${k}"], textarea[name="${k}"]`);
        if (box) box.value = v;
      }
  } catch {
    /* nothing kept */
  }
  form.addEventListener('input', save);
  form.addEventListener('change', save);

  const read = (): Brief => {
    const d = new FormData(form);
    const get = (k: string) => String(d.get(k) ?? '').trim();
    return { type: get('type'), name: get('name'), contact: get('contact'), message: get('message'), budget: get('budget'), deadline: get('deadline'), links: get('links') };
  };

  const say = (text: string, kind: 'ok' | 'error' | 'busy' = 'ok') => {
    status.textContent = text;
    status.dataset.kind = kind;
  };

  /** Mark what is missing and move to it. Returns the brief when it is complete. */
  const validate = (): Brief | null => {
    const b = read();
    const missing: Array<[string, HTMLElement | null]> = [];
    if (!b.type) missing.push(['the kind of website', types.querySelector('input')]);
    if (!b.name) missing.push(['your name', form.querySelector<HTMLElement>('[name="name"]')]);
    // a phone number (at least 9 digits) or an email address
    const reachable = /@.+[.]/.test(b.contact) || (b.contact.match(/[0-9]/g) ?? []).length >= 9;
    if (!reachable) missing.push([b.contact ? 'a full WhatsApp number or email' : 'a WhatsApp number or email', form.querySelector<HTMLElement>('[name="contact"]')]);
    if (!b.message) missing.push(['a few words about the project', form.querySelector<HTMLElement>('[name="message"]')]);
    types.classList.toggle('is-missing', !b.type);
    form.querySelectorAll<HTMLElement>('.rfield').forEach((f) => {
      const input = f.querySelector<HTMLInputElement | HTMLTextAreaElement>('input, textarea');
      f.classList.toggle('is-missing', !!input?.required && (!input.value.trim() || (input.name === 'contact' && !reachable)));
    });
    if (!missing.length) return b;
    play('hmm');
    say(`Still needed: ${missing.map((m) => m[0]).join(', ')}.`, 'error');
    missing[0][1]?.focus({ preventScroll: true });
    const block = missing[0][1]?.closest<HTMLElement>('.rfield, fieldset');
    block?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return null;
  };
  form.addEventListener('input', () => {
    if (status.dataset.kind === 'error') {
      types.classList.remove('is-missing');
      form.querySelectorAll('.is-missing').forEach((f) => f.classList.remove('is-missing'));
      say('');
    }
  });

  copy.addEventListener('click', () => {
    if (!lastMessage) return;
    const done = (ok: boolean) => {
      copy.textContent = ok ? 'Copied' : 'Could not copy';
      play(ok ? 'copied' : 'hmm');
    };
    if (navigator.clipboard) navigator.clipboard.writeText(lastMessage).then(() => done(true), () => done(false));
    else done(false);
  });

  const postEmail = async (b: Brief): Promise<boolean> => {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: site.web3formsKey,
        subject: `Website request: ${b.type} — ${b.name}`,
        from_name: `${site.name} website`,
        botcheck: new FormData(form).get('botcheck') ? 'x' : '',
        'Website type': b.type,
        Name: b.name,
        Contact: b.contact,
        Budget: b.budget || '—',
        Deadline: b.deadline || '—',
        References: b.links || '—',
        Message: b.message,
      }),
    });
    const json = (await res.json().catch(() => null)) as { success?: boolean } | null;
    return res.ok && !!json?.success;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const via = ((e as SubmitEvent).submitter as HTMLButtonElement | null)?.dataset.send ?? (site.whatsapp ? 'whatsapp' : 'email');
    const b = validate();
    if (!b) return;
    // a filled honeypot means a bot: pretend it worked
    if (new FormData(form).get('botcheck')) return say('Thank you — your request is on its way.');

    if (via === 'whatsapp') {
      // open first, inside the click, or pop-up blockers stop it
      lastMessage = composeMessage(b);
      const url = whatsappLink(lastMessage);
      play('sent');
      const win = window.open(url, '_blank');
      if (win) win.opener = null;
      say('WhatsApp is opening with your message written out. Press send there and it reaches me. Did it not open? Use a button below.');
      again.href = url;
      copy.textContent = 'Copy the message';
      after.hidden = false;
      form.classList.add('is-sent');
      if (hasMail) await postEmail(b).catch(() => false);
      // in-app browsers (Instagram, TikTok) block new tabs: open WhatsApp in this one instead
      if (!win) window.location.href = url;
      return;
    }

    say('Sending…', 'busy');
    mailBtn.disabled = true;
    try {
      const ok = await postEmail(b);
      play(ok ? 'sent' : 'hmm');
      if (ok) {
        say('Sent. Thank you — I will reply on the contact you gave.');
        form.classList.add('is-sent');
        form.reset();
      } else say('That did not go through. Please send it on WhatsApp instead.', 'error');
    } catch {
      play('hmm');
      say('No connection to the mail service. Please send it on WhatsApp instead.', 'error');
    } finally {
      mailBtn.disabled = false;
    }
  });
}
