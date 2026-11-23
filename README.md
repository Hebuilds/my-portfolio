# noirgrid — official portfolio

The Noirgrid portfolio: a light, fast, award-style single page built around
**the Reactive Split** — the desk (everything you can do) on the left, the grid
(a living canvas of the N-mark that reacts to you) on the right.
See [DESIGN.md](DESIGN.md) for the full design system and reference analysis.

## Run it

```
npm install
npm run dev        # http://localhost:5190
npm run build      # production build in dist/
npm run lint       # oxlint
```

Dev flags: `?static` forces the reduced-motion path, `?pointer` forces
pointer-device features (cursor, previews, rail) on in emulated browsers.

## Wire the real contact actions

Edit [src/data/site.ts](src/data/site.ts):

- `web3formsKey` — free access key from web3forms.com; the form posts real
  submissions to your inbox once set (until then it runs in demo mode).
- `contactEmail` — shown in the footer.
- `whatsappNumber` — international format without `+` (e.g. `2507…`); enables
  the WhatsApp quick action.
- `socials` — fill `href`s to activate the footer links.

## Swap in real projects

Edit [src/data/projects.ts](src/data/projects.ts): set each project's `link`
(live/GitHub-hosted URL) and refine titles/blurbs. Posters are generated on a
canvas until real screenshots replace them (next step: add an `image` field and
drop files in `public/work/`).

## Where things live

- `src/sections/` — Loader, Hero (the split), FlipReveal (the book moment),
  Work, Bands (marquee + pixel trail), Capabilities, About, Contact, Footer
- `src/canvas/ReactiveGrid.ts` — the reactive dot-grid; `src/lib/gridBus.ts`
  is how the desk talks to it
- `src/motion/` — MaskLines, FitText, LabelRoll, Cursor, ScrollRail, Marquee,
  PixelTrail
- `src/styles/global.css` — tokens (ink `#0B0D12`, lime `#A6D800`, paper
  `#F4F5F1`), type scale, icon animations
