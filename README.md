# Noirgrid — official portfolio

One long page: a 3D wordmark you can push around, the work, what is on offer, and a
request form that opens WhatsApp with the message already written.
Design rules are in [docs/DESIGN.md](docs/DESIGN.md).

## Run it

```
npm install
npm run dev        # http://localhost:5190
npm run build      # production build in dist/
```

Add `?static` to the address to see the page exactly as it is without 3D.

## The one file you edit: `src/site.ts`

| What | Where |
|---|---|
| WhatsApp number the form writes to | `site.whatsapp` (digits only, with country code) |
| Email shown in the footer | `site.email` (empty = hidden) |
| Email delivery of requests | `site.web3formsKey` — paste the free key from web3forms.com |
| Instagram, TikTok… | `site.socials` |
| Google Business Profile links (footer card, menu, request panel) | `site.google` — also update the structured data at the top of `index.html` if the phone, hours or links change |
| Projects (title, tags, blurb) | `projects` |
| A project's live link | `link` on that project — the tile then opens it (leave `''` for no link) |
| A project's preview | recorded from the live site, see "Recording the previews" below |
| Which projects a service row points to | `examples` on that service |
| Kinds of website offered (also the form's choices) | `services` |
| Budget choices in the form | `budgets` |

Headline and paragraph copy is plain HTML in `index.html`.

## Recording the previews

Each Work tile plays a short silent recording of the real site scrolling. They are made by
`tools/capture.mjs`, which drives the Chrome already on this machine and encodes with ffmpeg:

```
node tools/capture.mjs              # record every project
node tools/capture.mjs ibg burger   # only these
node tools/capture.mjs ibg --probe  # save a few test frames, no video
```

For each project it writes `public/work/<id>.mp4` (the loop), `<id>.jpg` (the still shown first)
and `<id>-s.jpg` (small, for the "recent work" row and hover cards). To add a project, add it to
`projects` in `src/site.ts` and to `SITES` in the script, then run the script for that id.

Videos are fetched and played only while their tile is on screen. Phones, data-saver and
reduced-motion visitors get the still and a "Play preview" button.

## How the request form works

1. The visitor picks a website type, gives a name, a way to reach them and a message.
   Budget, deadline and reference links are optional.
2. **Send on WhatsApp** opens `wa.me/<your number>` with everything written out.
   Nothing is sent until they press send in WhatsApp.
3. With `web3formsKey` set, the same request is also emailed to you through Web3Forms,
   and a second button, **Send by email**, appears for people without WhatsApp.

Every "Request this" row in the services list jumps to the form with that type selected.

## Where things live

- `index.html` — all sections and copy
- `src/site.ts` — contact details, projects, services
- `src/main.ts` — the page: scroll, text reveals, form, colour toggle. Loads without 3D.
- `src/gl/boot.ts` — everything WebGL, downloaded after the page is usable
- `src/scenes/hero.ts` + `physics.ts` — the NOIRGRID wordmark and its small physics solver
- `src/scenes/loop.ts` — the ring that leaves the wordmark and rides down the page
- `src/scenes/tiles.ts` + `src/ui/work.ts` — project stills, recordings, the recent-work row, service hover cards
- `tools/capture.mjs` — records the live sites (not part of the built site)
- `src/scenes/gridline.ts` — the Noirgrid line: its route is built from the layout (the statement split and the lime banner)
- `src/core/grid.ts` — the 12-column grid in pixels
- `src/ui/loader.ts` — the N-mark loader (its styles are inline in `index.html` so it shows instantly)
- `src/ui/chrome.ts` — the full-screen menu
- `src/gl/fluid.ts` + `stage.ts` — the water under the cursor
- `src/ui/request.ts` — the form
- `src/styles/` — tokens (colours, type), base components, section layout
