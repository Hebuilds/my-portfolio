# DESIGN.md — Noirgrid official portfolio (the `redesign` branch)

Same site, same content, new orientation: a loud, playful, hand-made page in the spirit of
sweet-tape.com — giant crooked words, colour bands with curved edges, taped papers, one
object that travels down the page, a waving ribbon, words that slide sideways, a chunky
call to action, stickers that tumble into the footer.

**The golden rule: it must be smooth and easy on a phone.** Every decision below is
checked against that first.

## 1. Orientation, not a copy

| The reference does | Noirgrid does |
|---|---|
| Their green, their fonts, their photos, their tape rolls | Only **lime, ink, paper**; Barlow Condensed, Space Grotesk, Caveat; our own project recordings |
| A 3D roll of tape travels down the page | **The N-mark as a thick badge** (lime face, ink face, milled rim) tumbles from the hero to the work section and lands there |
| "PULL ME" tab | **BOOK ME** tab: pulls the booking sheet down |
| Product slider | **Three featured projects**, then a link to a separate All work page |
| ① TO CREATE ② TO FIX ③ TO PROTECT | **① YOU WRITE ② I BUILD ③ WE LAUNCH** |
| "LET'S MAKE IT STICK!" | **LET'S BUILD YOURS!** |
| Stickers in the footer | The six kinds of website as round stickers; tap one to book that kind |

## 2. Brand

| Token | Hex | Use |
|---|---|---|
| `--lime` | `#A6D800` | lime bands, buttons, stickers, highlights on ink |
| `--ink` | `#0B0D12` | ink bands, all text on lime and paper, the logo chip |
| `--paper` | `#F4F5F1` | cards, notes, labels, the booking sheet, text on ink |

Nothing else. (`--lime-deep`, `--ink-soft`, `--paper-deep` are shades of the three.)
Bands alternate **lime → ink → lime → ink**; this replaces the old "light only" rule and the
invert toggle is gone.

The logo is always the artwork from `public/brand/`. On lime it sits on an ink chip
(`.logo-chip`) so the white wordmark reads.

## 3. Type

| Face | Use |
|---|---|
| **Barlow Condensed Black** (`.d`, `.eyebrow`) | every big word, labels, buttons, stickers. Always uppercase, line-height 0.84. |
| **Space Grotesk** 400/500 | sentences, form fields |
| **Caveat** 600 (`.hand`) | handwritten notes only, never for anything that must be read to use the site |

Giant words are set **letter by letter** (`src/ui/letters.ts`): each letter has a small fixed
tilt and lift, and drops in from above the first time it is seen. A word never breaks in the
middle. Screen readers get the plain text.

Few words. A section is a phrase, not a paragraph; the only paragraphs are project
descriptions and the form's help text.

## 4. Building blocks

- **Band** (`.band--lime`, `.band--ink`): full-width colour with a crumpled-paper texture
  (`public/tex/*.webp`, made by `tools/texture.mjs`; plain tiled pictures, no blend modes).
- **Dip** (`.dip`): the band above bulges down into the next one in a wide arc.
- **Tape** (`.tape`): a translucent strip across the top of anything stuck to the page.
- **Squircle corners** (`--sq`): every picture and card.
- **Sticker** (`.sticker`): a round badge in the family of the N-mark badge: a coloured ring with words
  running round it and a core in the opposite colour holding the name. Three skins (lime ring,
  paper ring, ink ring with a lime core); never a flat lime disc.
- **Tilt**: papers, pictures and buttons sit a few degrees off straight. Hover or tap turns
  them the other way with a small overshoot (`--ease-back`).

## 5. The pages

**Home** (`index.html`)

1. **Loader** — ink screen; the N-mark draws itself while fonts and textures load, then
   flies into the logo chip and the ink wipes away at 45°. Short on repeat visits, 6 s cap.
2. **Hero** (lime) — `I'M YOUR [logo] CREATIVE`, then **WEB / DESIGNER** as large as the
   screen allows, and a taped **BOOK A WEBSITE →** label. The badge rests on the bottom edge.
3. **The desk** (ink) — a to-do note, a paper card whose sentence inks in as you scroll,
   a browser card playing a recording, a print. Each drifts at its own pace.
4. **Ribbon** — `CREATIVE DESIGNER • WEB DESIGNER • WEB DEVELOPER • KIGALI` running along a
   waving strip of paper; scrolling pushes it faster.
5. **Featured work** (lime) — the badge lands in the header. One project on stage: its
   name giant behind a rounded screen, two stills, a round VISIT sticker. Switch with the
   round buttons, the arrows, arrow keys or a swipe. Then **VIEW ALL WORK →**.
6. **Giant words** (ink) — the screen holds still while ① YOU WRITE ② I BUILD ③ WE LAUNCH
   slide past with stills, notes and service stickers pinned to them.
7. **Call to action** (lime) — picture + ink card, **Book a website** and **WhatsApp me**.
8. **Footer** (ink) — links, logo, giant NOIRGRID, round social buttons, and the service
   stickers dropping in and settling.

**All work** (`work/index.html`) — title, then every project in `src/site.ts` as a tilted
tile with its recording, tags, description and a **Visit site** button (a project with no
`link` shows none), then the same call to action and footer.

**Always in reach, on both pages:** the **BOOK ME** tab (top right) and the round
**WhatsApp** button (bottom right). At the very end of a page a small note pops up above the
WhatsApp button asking for five stars on Google; it opens Google's review box and can be closed.

## 6. Phone rules

- **No WebGL, no canvas.** Everything is HTML and CSS moved with `transform` and `opacity`.
  The badge is two printed faces and forty rim panels in CSS 3D.
- **On phones, nothing that moves with the scroll is moved by script.** A finger's scroll is drawn by
  the browser's scroll engine; script hears about it a frame or two late, so a script-placed
  element trails the page and jumps on a fast flick. The badge's whole route is written once as
  keyframes and tied to the scroll position (`animation-timeline: scroll()`), so the scroll
  engine moves it. Browsers without that (iPhones before iOS 26) get a floating, gliding
  fallback. Apply the same rule to anything new that travels with the scroll.
- **Phones scroll natively.** Eased scrolling (Lenis) is switched on only for a mouse.
- **Sideways words use `position: sticky`** and one transform on one row; the browser does
  the pinning. The row is smaller on a phone so two or three letters are on screen at once,
  and the ride is shorter.
- **One recording at a time**, only on screen. Phones, data-saver and reduced motion get the
  still and a Play button.
- **No layer per letter.** Only the things that move continuously keep their own layer
  (the badge, the sideways row, the footer stickers).
- Tap targets are at least 44 px. Form fields are 16 px so phones do not zoom on focus.
- The page never scrolls sideways.
- The footer physics is six circles and a floor; it runs only while the footer is on
  screen and stops when everything has come to rest.
- **Reduced motion:** everything is in place from the start; no drop-ins, no travelling
  badge (it waits at its landing spot), no drift; the sideways words become a row you can
  swipe; stickers lie on the floor.

## 7. Weight

Home page first load: about 64 kB of script (gzipped), 8 kB of CSS, three font files,
two small texture tiles and the logo. Recordings load only when one is about to play.

## 8. Do not

- Add a fourth colour, a gradient wash, glass or glow.
- Put real text in the handwritten face.
- Add anything that follows the cursor or that only works with a mouse.
- Start a video by itself on a phone.
- Add a project to the home page without taking one off (three is the number).
- Show the clothing project under any other name than "Clothing brand", or link it.
- Link to Google Maps, show a map, or put an address or coordinates anywhere (page or
  structured data): the business profile's pin is a home address. City name only.
