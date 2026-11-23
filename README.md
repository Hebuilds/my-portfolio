# noirgrid — official portfolio

The Noirgrid portfolio v2, "**The Instrument & The Stage**" (quynh.moe-inspired):
one fixed screen, no page scroll. Left = the instrument (rotating N-clock,
a companion that reacts to everything you do, invert-color toggle). Right = the
stage with three modes — `#work` (stacked project browser), `#about`, and
`#request` (a one-screen intake where the N-mark grows eyes and watches you
type). See [DESIGN.md](DESIGN.md) for the design system and reference analysis.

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

- `src/app/SplitShell.tsx` — the two panes, mode state, hash sync, mobile dock
- `src/left/` — Instrument, NClock (the rotating dial), Companion (the
  mode-reactive layer + the request-mode character), InvertToggle
- `src/right/` — TopBar, WorkBrowser (stacked titles over poster backdrops),
  AboutMode, RequestMode (the intake), CaseOverlay
- `src/lib/companionBus.ts` — how the stage talks to the instrument
- `src/sections/Loader.tsx` — the N-mark assembly loader
- `src/motion/` — MaskLines, FitText, LabelRoll, Cursor, Marquee, PixelTrail
- `src/canvas/` — poster generator + the (currently parked) ReactiveGrid
- `src/styles/global.css` — tokens (ink `#0B0D12`, lime `#A6D800`, paper
  `#F4F5F1`), invert-color swap, type scale, icon animations
