# DESIGN.md — Noirgrid official portfolio

A refined rebuild of the NOIRGRID 3D studio site (`Desktop/wooo/design-showcase`):
same design language and signature motion, re-dressed in the Noirgrid brand and
re-ordered around one job — getting a visitor to request a website.

## 0. What is ours (and must stay that way)

The first build followed lusion.co closely. Pass 3 replaced every borrowed signature with one derived from the **N-mark** (a 45° bar, two corner triangles, one lime) and the **grid** in the name. Keep it that way:

| Instead of (Lusion) | Noirgrid does |
|---|---|
| A free-hand ribbon per section | **One grid line** (`src/scenes/gridline.ts`): enters from the right edge, runs down the empty seventh column beside the intro, turns at a rounded elbow and cuts across the lime banner at 45° like the N's bar, coming to rest just below it. Its tip, a lime arrowhead, follows the reader's eye line (62% down the screen). (Pass 4: the left-margin run and its station squares were removed at Yves's request.) |
| Big rounded corners everywhere | Pictures, cards and panels have soft corners (`--radius`, 14–22 px); **buttons and chips** keep one small 45° cut corner. |
| No structure on show | A faint **12-column grid** behind the page (drawn by the canvas, so the water bends it), mono **kickers** (`03 — Selected work`) and **rulers** instead of tick rows. (Pass 4: the cursor crosshair was removed.) |
| Card on the left that scales into a reel | The lime card sits **on the right** and grows **one column at a time**; the lime switches on in square cells along the diagonal. |
| Two pills + dropdown menu | The lime request button and the **N-mark menu button** (folds into an ×). The menu is **full screen**: big numbered links on the left, a rounded preview of each section on the right, request/WhatsApp/Google Maps along the bottom. |
| Generic preloader | **The N-mark loader** (`src/ui/loader.ts`): the bar draws, the triangles slot in, a counter follows real loading (fonts, 3D, shaders, first pictures), then the mark flies into the header logo and the paper wipes away at 45°. Short on repeat visits, 6 s cap. |
| Letter-roll hovers, magnetic pills | Buttons: a fill sweeps through at 45°. Links: an underline draws and ends in a tick. Nothing follows the cursor except the crosshair and the water. |
| Even two-column work grid | Asymmetric: lead project full width, then 7/5 and 5/7 spans with the narrow tile dropped; mono index numbers beside the titles. |
| Smooth water | **Grid water**: the refraction moves in 14 px square cells. |
| General Sans | Space Grotesk + Space Mono. |

## 0b. Performance rules (pass 4)

- The 3D wordmark always renders at full device pixel ratio (max 2) with 4× anti-aliasing (2× on phones). When frames run slow the site saves on the water first (cheaper solver → half rate → off), and only phones may lower the page resolution.
- One project recording plays at a time: the tile most in view.
- Nothing reads layout on mouse move.

## 1. Brand

| Token | Hex | Use |
|---|---|---|
| `--ink` | `#0B0D12` | text, the wordmark pieces, the main form button |
| `--lime` | `#A6D800` | **the request colour**: every "Request a website" control, the banner, the form panel, selected choices. Three small pieces in the wordmark. |
| `--paper` | `#F4F5F1` | the page |
| `--card` | `#FFFFFF` | cards, the form |
| `--mist` / `--frame` | `#E3E5DD` / `#E6E8E0` | quiet surfaces, the hero wall |
| `--ash` | `#595E66` | secondary text |

- Logo: the files in `noirgrid logo/` (copied to `public/brand/`). Light version on paper, dark version when inverted.
- **Light only.** The system's dark mode is ignored. Dark exists solely behind the "invert colours" toggle (header, menu, footer); the choice is remembered on that device.
- **The hero never inverts.** It is a photograph of a studio set: pale wall, black letters, in both modes. The travelling ring is ink inside the frame and over lime, and turns paper-white while it is over the dark page.
- Lime means "request". It is not used as decoration elsewhere, so the call to action is never competing with anything.
- Type: **Space Grotesk** 400/500 for headlines and text (display 500, tracking −0.045em, line-height 0.92); **Space Mono** 400 for every label, number, tag, button and coordinate (uppercase, 11–14px).
- Shapes: square, with **one corner cut at 45°** (top-right) — frames, cards, buttons, chips. No rounded corners, no pills.
- No gradients, no blur, no drop shadows beyond one soft card shadow.

## 2. Page order

1. **Hero** — one sentence, the lime request button, and the 3D wordmark. Directly under it, a "Recent work" row names the seven sites.
2. **About** — "Design and code from one desk", with a small lime card…
3. **Request banner** — …that grows into a full-width lime banner as you scroll.
4. **Work** — seven live sites, each tile a looping recording of the real thing. IBG CBC leads full-width.
5. **Services** — six kinds of website; each row names what was already built of that kind (with a hover card) and jumps to the form with that type chosen.
6. **How it works** — three steps.
7. **Request** — the form, on a lime panel.
8. **Footer**.

The request button is reachable at every moment: header pill on wide screens,
a floating button on phones (hidden only while the form itself is on screen).

## 3. Signature motion (kept from the original)

- **The wordmark.** NOIRGRID built from capsules, arcs and one ring, each sprung to its place. The cursor is an invisible ball that knocks pieces out; they tumble back. Two lines (NOIR / GRID) on tall frames.
- **The ring.** The O leaves the wordmark on first scroll, crosses the frame's edge, rides the page margin past the work and comes to rest beside the request form. Its bead rolls toward the cursor. (Wide screens and tablets only.)
- **Water.** A fluid simulation under the cursor refracts the page and drags the pictures.
- **Liquid pictures.** Tiles and the banner arrive with a wavy wipe and zoom on hover; the recordings play through the same effect.
- **The grid line** (see §0). Replaces the free-hand ribbons.
- **Masked line reveals** for headings.

## 3b. Lighting the wordmark

Black gloss on a pale wall only looks good if the highlights sit on the faces and the edges stay dark.

- The pieces reflect a purpose-built studio (`studioEnv` in `src/gl/materials.ts`): a dark room, one overhead softbox and a strip light either side of the camera. Nothing bright beside or behind the pieces.
- Ink is lacquer: a soft base under a sharp clear coat. Graphite is satin metal. Lime carries a little of its own light so the filmic curve does not grey it.
- The backdrop is paper that is brightest where the key light lands and falls away to the corners; shadows on it are soft and slightly blue.
- Do not add rim or back lights: against a light wall they turn black edges grey.

## 4. What was refined

- **Loads without 3D.** The page (text, buttons, form, placeholders) is HTML, CSS and 61 kB of script. Three.js is a second download that starts once the page is readable; a still N-mark holds the hero frame until it arrives. No preloader.
- **No physics engine download.** The 4.3 MB WASM engine is replaced by a ~200-line solver written for this hero.
- **One 3D scene instead of nine.** Project pictures are flat images on WebGL planes, so the liquid effects stay while the per-frame cost drops to almost nothing.
- **Phones:** one small 3D picture, no travelling ring, cheaper materials, water that switches off when still, canvas that ignores the address bar.
- **Fallbacks:** no WebGL, or the browser's data-saver, shows the complete page with still pictures (`?static` to preview). Reduced motion: no smooth scroll, no water, wordmark already assembled.

## 5. Rules for later changes

- A new button that asks for work is lime. Nothing else is.
- Any picture frame gets `data-gl` and a still child (`<canvas>` or `<img>`), so it works before and without 3D.
- Project pictures are always captures of the real site, never mock-ups. A project that must stay anonymous gets a generic title, no link, and a capture framed to leave its name out.
- Never put a dark full-bleed section on the page; inverted mode is the only dark.
- Copy is first person, plain, specific. No invented numbers, clients or testimonials.
