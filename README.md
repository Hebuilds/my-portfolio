# Noirgrid — official portfolio

Two pages in lime, ink and paper: a home page that scrolls like a desk of taped papers,
and a separate page with all the work. Every route ends in the same place: the booking
form, which opens WhatsApp with the message already written.
Design rules are in [docs/DESIGN.md](docs/DESIGN.md).

## Run it

```
npm install
npm run dev        # http://localhost:5190  (All work: /work/)
npm run build      # production build in dist/
```

## Branches

- `main` is the live site (noirgrid.vercel.app).
- `redesign` holds this design. Vercel builds a preview link for it; nothing reaches the
  live site until `redesign` is merged into `main`.

## The one file you edit: `src/site.ts`

| What | Where |
|---|---|
| WhatsApp number (the form, the round WhatsApp button, every WhatsApp link) | `site.whatsapp` (digits only, with country code) |
| Email | `site.email` (empty = hidden) |
| Email delivery of bookings | `site.web3formsKey` — paste the free key from web3forms.com |
| Instagram, TikTok… | `site.socials` |
| The "Give us 5 stars on Google" note and the review link in the footer | `site.google.review` (empty = hidden). There is no map link on the site on purpose. |
| Projects (title, tags, description) | `projects` |
| A project's live link | `link` on that project (leave `''` and it shows no link) |
| **Which three projects are on the home page** | `featured: true` on those projects |
| Kinds of website offered (the form's choices and the round stickers) | `services` (`short` is the sticker text) |
| Budget choices in the form | `budgets` |

Headlines and short lines of copy are plain HTML in `index.html` and `work/index.html`.

## Project pictures and recordings

Everything is in `public/work/`, named by the project's `id`:

| File | Used for |
|---|---|
| `<id>.mp4` | the silent looping recording |
| `<id>.jpg` | the still shown before the recording plays |
| `<id>-s.jpg` | the small round button on the home page |
| `<id>-b.jpg`, `<id>-c.jpg` | two more stills, used around the home page |

**Using your own video:** save it as `public/work/<id>.mp4` (1280 × 826 looks best, no sound
needed), then run `node tools/stills.mjs <id> --poster` to remake all four pictures from it.

**Recording a live site instead:** `tools/capture.mjs` drives the Chrome on this machine and
encodes with ffmpeg:

```
node tools/capture.mjs              # record every project
node tools/capture.mjs ibg burger   # only these
node tools/stills.mjs ibg burger    # then cut the two extra stills
```

To add a project: add it to `projects` in `src/site.ts` (and to `SITES` in `tools/capture.mjs`
if you record it), then make its files as above.

One recording plays at a time, and only while it is on screen. On phones, with data-saver or
with reduced motion, visitors see the still and a **Play** button.

## How booking works

1. **Book me** (the tab at the top right), **Book a website** and any round service sticker
   open the booking sheet. A sticker also pre-selects its kind of website.
2. The visitor picks a kind, gives a name, a way to reach them and a message.
   Budget, deadline and links are optional.
3. **Send on WhatsApp** opens `wa.me/<your number>` with everything written out.
   Nothing is sent until they press send in WhatsApp.
4. With `web3formsKey` set, the same booking is also emailed to you, and a second button,
   **Send by email**, appears for people without WhatsApp.

The round WhatsApp button in the corner is on every screen and opens a chat directly.

## Where things live

- `index.html` — the home page: sections and copy, the loader's styles and markup
- `work/index.html` — the All work page
- `src/site.ts` — contact details, projects, services
- `src/main.ts`, `src/work.ts` — what each page starts
- `src/ui/shell.ts` — everything both pages share: Book me tab, WhatsApp button, booking sheet, call to action, footer
- `src/ui/request.ts` — the form and the WhatsApp message
- `src/ui/loader.ts` — the N-mark loader
- `src/ui/letters.ts` — giant words set letter by letter, and their drop-in
- `src/ui/badge.ts` — the 3D N-mark badge and its trip down the page
- `src/ui/desk.ts` — the taped papers: drift and the sentence that inks in
- `src/ui/ribbon.ts` — the waving strip of words
- `src/ui/featured.ts` — the three-project slider
- `src/ui/giant.ts` — the words that slide sideways
- `src/ui/stickers.ts` — round labels and the small physics that drops them into the footer
- `src/ui/videos.ts` — one recording at a time
- `src/core/` — device checks, scrolling, loading progress
- `src/styles/` — `tokens.css` (colours, fonts), `base.css` (shared), `home.css`, `work.css`
- `tools/` — `capture.mjs`, `stills.mjs`, `texture.mjs` (makes the paper textures in `public/tex/`); none of it ships
