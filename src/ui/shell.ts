import { inject } from '@vercel/analytics';
import { env, esc } from '../core/env';
import { lockScroll } from '../core/scroll';
import { initSound, play } from '../core/sound';
import { projects, services, site } from '../site';
import { initPit, sticker } from './stickers';

/* Small icons, drawn to sit in a round button. */
const ICON = {
  whatsapp:
    '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill-rule="evenodd" d="M16 3C8.8 3 3 8.8 3 16c0 2.300.6 4.500 1.700 6.400L3 29l6.800-1.700c1.900 1 4 1.600 6.200 1.600 7.200 0 13-5.800 13-13S23.200 3 16 3zm6.600 16.300c-.3-.2-2-1-2.300-1.100-.3-.1-.5-.2-.7.2-.2.300-.8 1.100-1 1.300-.2.200-.4.200-.7.100-1.600-.8-3-1.900-4-3.600-.3-.5.3-.5.8-1.600.1-.2 0-.4 0-.5-.1-.2-.7-1.800-1-2.400-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.100-.9.400-.3.300-1.200 1.200-1.200 2.900s1.200 3.300 1.400 3.600c.2.200 2.400 3.700 5.900 5.100 2.200.9 3 .9 4.100.8.700-.1 2-.8 2.300-1.600.3-.8.3-1.500.2-1.600-.1-.2-.3-.3-.6-.4z"/></svg>',
  instagram:
    '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill-rule="evenodd" d="M9 3h14a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6V9a6 6 0 0 1 6-6zm0 2.600A3.400 3.400 0 0 0 5.600 9v14A3.400 3.400 0 0 0 9 26.400h14a3.400 3.400 0 0 0 3.400-3.400V9A3.400 3.400 0 0 0 23 5.600H9zm7 3.900a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13zm0 2.600a3.900 3.900 0 1 0 0 7.800 3.900 3.900 0 0 0 0-7.800zm7.200-4.800a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3z"/></svg>',
  linkedin:
    '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6.5 11.6h4.1V26H6.5zM8.6 5.2a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8zM13.2 11.6h3.900v2c.6-1.100 2.100-2.300 4.300-2.300 4.600 0 5.500 3 5.500 6.900V26h-4.100v-7c0-1.700 0-3.800-2.300-3.800s-2.700 1.800-2.700 3.700V26h-4.100z"/></svg>',
  tiktok:
    '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M21 3c.4 3.300 2.300 5.300 5.500 5.600v4.100c-2 .1-3.800-.5-5.500-1.600v8.400c0 4.400-3.300 7.500-7.500 7.500S6 23.900 6 19.800c0-4.400 3.800-7.800 8.300-7.200v4.300c-1.900-.5-3.900.8-3.900 2.900 0 1.800 1.400 3.100 3.100 3.100 1.900 0 3.200-1.300 3.200-3.400V3H21z"/></svg>',
};

const LOGO_DARK = '<img src="/brand/02_noirgrid_dark_horizontal.png" alt="Noirgrid" width="3000" height="750" />';

const sheetHTML = `
  <div class="sheet__scrim" data-sheet-close></div>
  <div class="sheet__panel" role="dialog" aria-modal="true" aria-label="Book a website" tabindex="-1">
    <nav class="sheet__nav" aria-label="Site">
      <a href="/">Home</a>
      <a href="/work/">All work</a>
      <a data-wa href="#">WhatsApp</a>
    </nav>
    <div class="sheet__body">
    <h2 class="sheet__title d">Book a website</h2>
    <p class="sheet__lead">Fill this in and WhatsApp opens with your message already written. Nothing is sent until you press send there.</p>
    <form class="rform" data-request novalidate>
      <fieldset>
        <legend><span class="rform__no">1</span>What kind?</legend>
        <div class="chips" data-types></div>
      </fieldset>
      <fieldset>
        <legend><span class="rform__no">2</span>You and the project</legend>
        <div class="rform__grid">
          <label class="rfield"><span>Your name</span><input type="text" name="name" autocomplete="name" maxlength="80" required /></label>
          <label class="rfield"><span>WhatsApp number or email</span><input type="text" name="contact" maxlength="120" autocomplete="tel" placeholder="e.g. 078 123 4567" required /></label>
          <label class="rfield rfield--wide"><span>Your message</span><textarea name="message" rows="3" maxlength="1500" placeholder="What the site is for and what it should do." required></textarea></label>
        </div>
      </fieldset>
      <fieldset>
        <legend><span class="rform__no">3</span>Optional</legend>
        <p class="rform__label">Budget</p>
        <div class="chips" data-budgets></div>
        <div class="rform__grid">
          <label class="rfield"><span>Deadline</span><input type="text" name="deadline" maxlength="80" placeholder="e.g. before 1 March" /></label>
          <label class="rfield"><span>Sites you like</span><input type="text" name="links" maxlength="400" placeholder="Paste a link or two" /></label>
        </div>
      </fieldset>
      <input class="hp" type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" aria-hidden="true" />
      <div class="rform__send">
        <button class="btn btn--ink" type="submit" data-send="whatsapp">Send on WhatsApp <i aria-hidden="true">→</i></button>
        <button class="btn btn--line" type="submit" data-send="email" hidden>Send by email</button>
      </div>
      <p class="rform__status" data-status role="status" aria-live="polite"></p>
      <div class="rform__after" data-after hidden>
        <a class="btn btn--line" data-again href="#" target="_blank" rel="noopener">Open WhatsApp again</a>
        <button class="btn btn--line" type="button" data-copy>Copy the message</button>
      </div>
      <p class="rform__privacy">Your details only go to me, inside the WhatsApp message you send. This site does not keep them. <a href="/privacy/">Privacy</a></p>
      <p class="rform__alt">Rather just talk? <a data-wa href="#">Message me on WhatsApp</a> · <span data-phone></span> <a data-mail href="#" hidden></a></p>
    </form>
    </div>
  </div>`;

function ctaHTML() {
  const pic = projects.find((p) => p.id === 'noirly') ?? projects[0];
  return `
  <div class="dip dip--ink"></div>
  <div class="cta__grid">
    <div class="cta__pic"><img src="${esc(pic.image)}" alt="" width="1280" height="826" loading="lazy" decoding="async" /></div>
    <i class="tape" aria-hidden="true"></i>
    <div class="cta__card">
      <h2 class="cta__title d"><span data-letters>Let's build</span><br /><span data-letters>yours!</span></h2>
      <p>Tell me what you need. I come back with a plan, a price and a date.</p>
      <div class="cta__btns">
        <button class="btn btn--lime" type="button" data-book>Book a website <i aria-hidden="true">→</i></button>
        <a class="btn btn--line" data-wa href="#">WhatsApp me</a>
      </div>
    </div>
  </div>`;
}

function footerHTML() {
  const rims = ['NOIRGRID • MADE IN KIGALI • NOIRGRID • MADE IN KIGALI •', 'DESIGN • BUILD • LAUNCH • DESIGN • BUILD • LAUNCH •'];
  const looks = ['sticker--ink', 'sticker--paper', '', 'sticker--ink', 'sticker--paper', ''];
  const pit = services
    .map((s, i) => sticker(esc(s.short), rims[i % 2], looks[i % looks.length], `data-book data-pick="${esc(s.id)}" role="button" tabindex="0" aria-label="Book: ${esc(s.title)}" style="--k:${[1.08, 0.96, 1.14, 0.94, 1.06, 1][i % 6]}"`))
    .join('');
  return `
  <div class="dip dip--lime"></div>
  <nav class="footer__nav" aria-label="Footer">
    <a href="/#work" data-scroll-to="#work">Work</a>
    <a href="/work/">All work</a>
    <button type="button" data-book>Book</button>
    <a data-wa href="#">WhatsApp</a>
  </nav>
  <div class="footer__mark">
    <span class="logo-chip">${LOGO_DARK}</span>
    <p class="footer__word d" data-letters="1.2">Noirgrid</p>
  </div>
  <div class="footer__socials">
    ${site.socials.map((s) => `<a href="${esc(s.href)}" target="_blank" rel="noopener" aria-label="${esc(s.label)}">${s.label === 'TikTok' ? ICON.tiktok : s.label === 'LinkedIn' ? ICON.linkedin : ICON.instagram}</a>`).join('')}
    <a data-wa href="#" aria-label="WhatsApp">${ICON.whatsapp}</a>
  </div>
  <button class="shake" type="button" data-shake hidden><i aria-hidden="true"></i>Shake your phone</button>
  <div class="pit" data-pit>${pit}</div>
  <p class="footer__legal">©2026 Noirgrid · founded by ${esc(site.founder.name)} · Kigali, Rwanda · <a data-google-review href="#" target="_blank" rel="noopener">Review on Google</a> · <a href="/privacy/">Privacy</a></p>`;
}

const STAR = '<svg viewBox="0 0 20 20"><path d="M10 1.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L10 14.9l-5.2 2.8 1-5.9L1.5 7.7l5.9-.8z"/></svg>';

/**
 * A small note that pops up beside the WhatsApp button once a visitor has reached the very
 * end of the page: it asks for five stars and opens Google's review box for Noirgrid.
 * It can be closed, and then stays away for the rest of the visit.
 */
function mountReview() {
  const end = document.querySelector<HTMLElement>('.footer__legal');
  if (!site.google.review || !end) return;
  const KEY = 'ng-review';
  try {
    if (sessionStorage.getItem(KEY)) return;
  } catch {
    /* private mode: just show it */
  }
  const note = document.createElement('div');
  note.className = 'rate';
  note.innerHTML = `
    <a class="rate__go" data-google-review href="#" target="_blank" rel="noopener">
      <span class="rate__stars" aria-hidden="true">${STAR.repeat(5)}</span>
      <span class="rate__ask">Like what you see?</span>
      <b>Give us 5 stars on Google</b>
    </a>
    <button class="rate__x" type="button" aria-label="Hide this note">×</button>`;
  document.body.appendChild(note);
  const done = () => {
    try {
      sessionStorage.setItem(KEY, '1');
    } catch {
      /* private mode */
    }
    note.classList.remove('is-on');
    window.setTimeout(() => note.remove(), 600);
  };
  note.querySelector('.rate__x')!.addEventListener('click', done);
  // once they have gone to leave a review there is no need to ask again
  note.querySelector('.rate__go')!.addEventListener('click', () => window.setTimeout(done, 400));
  new IntersectionObserver((entries) => note.classList.toggle('is-on', entries.some((e) => e.isIntersecting)), { threshold: 0.6 }).observe(end);
}

/**
 * Everything both pages share: the BOOK ME tab, the WhatsApp button, the booking sheet,
 * the closing call to action and the footer. Built here once so the two pages cannot drift apart.
 */
export function mountShell() {
  const html = document.documentElement;

  const tab = document.createElement('button');
  tab.className = 'tab';
  tab.type = 'button';
  tab.setAttribute('aria-haspopup', 'dialog');
  tab.setAttribute('aria-expanded', 'false');
  tab.textContent = 'Book me';
  document.body.appendChild(tab);

  const fab = document.createElement('a');
  fab.className = 'fab';
  fab.setAttribute('data-wa', '');
  fab.setAttribute('aria-label', 'Message Noirgrid on WhatsApp');
  fab.href = '#';
  fab.innerHTML = `${ICON.whatsapp}<span>WhatsApp me</span>`;
  document.body.appendChild(fab);

  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  // the page's eased scrolling must leave the wheel alone in here, or the form cannot be scrolled
  sheet.setAttribute('data-lenis-prevent', '');
  sheet.setAttribute('aria-hidden', 'true');
  sheet.innerHTML = sheetHTML;
  document.body.appendChild(sheet);
  const panel = sheet.querySelector<HTMLElement>('.sheet__panel')!;
  const body = sheet.querySelector<HTMLElement>('.sheet__body')!;

  document.querySelectorAll<HTMLElement>('[data-cta]').forEach((el) => (el.innerHTML = ctaHTML()));
  const footer = document.querySelector<HTMLElement>('[data-footer]');
  if (footer) footer.innerHTML = footerHTML();

  // ---- the sheet ----
  let open = false;
  let lastFocus: HTMLElement | null = null;
  const set = (next: boolean, pick?: string) => {
    if (pick) window.dispatchEvent(new CustomEvent('book:pick', { detail: pick }));
    if (next === open) return;
    open = next;
    html.classList.toggle('sheet-open', open);
    sheet.setAttribute('aria-hidden', String(!open));
    tab.setAttribute('aria-expanded', String(open));
    tab.textContent = open ? 'Close' : 'Book me';
    // a page turning open, or the book shutting
    play(open ? 'open' : 'shut');
    lockScroll(open);
    if (open) {
      lastFocus = document.activeElement as HTMLElement | null;
      body.scrollTop = 0;
      window.setTimeout(() => panel.focus({ preventScroll: true }), 80);
    } else lastFocus?.focus?.({ preventScroll: true });
  };
  tab.addEventListener('click', () => set(!open));
  window.addEventListener('sheet:close', () => set(false));
  document.addEventListener('click', (e) => {
    const t = e.target as Element | null;
    if (t?.closest('[data-sheet-close]')) return set(false);
    const book = t?.closest<HTMLElement>('[data-book]');
    if (book) {
      e.preventDefault();
      set(true, book.dataset.pick);
    }
  });
  window.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement | null;
    // stickers act as buttons
    if ((e.key === 'Enter' || e.key === ' ') && t?.matches('[data-book][role="button"]')) {
      e.preventDefault();
      return set(true, t.dataset.pick);
    }
    if (!open) return;
    if (e.key === 'Escape') return set(false);
    if (e.key !== 'Tab') return;
    // keep Tab inside the sheet (and its tab)
    const list = [tab, ...panel.querySelectorAll<HTMLElement>('a[href], button:not([hidden]), input:not(.hp), textarea')].filter((el) => !el.hidden);
    const i = list.indexOf(document.activeElement as HTMLElement);
    const next = e.shiftKey ? (i <= 0 ? list.length - 1 : i - 1) : i === list.length - 1 ? 0 : i + 1;
    e.preventDefault();
    list[next].focus();
  });

  // the site's sounds and the button that turns them off
  initSound();
  const pit = document.querySelector<HTMLElement>('[data-pit]');
  if (pit) initPit(pit);
  mountReview();
  if (env.touch) html.classList.add('is-touch');
  // visitor statistics (Vercel Web Analytics: no cookies, anonymous totals). Only on the live site.
  if (import.meta.env.PROD) inject();
}
