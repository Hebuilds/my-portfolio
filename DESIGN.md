# DESIGN.md — Noirgrid official portfolio

The reference analysis + design system for noirgrid.com ("The Reactive Split").
Built 2026-11 from four references Yves picked, with the Noirgrid brand assets in `noirgrid logo/`.

## 1. Brand

| Token | Hex | Use |
|---|---|---|
| `ink` | `#0B0D12` | text, dark panels, the N-mark strokes |
| `lime` | `#A6D800` | THE accent. Sparingly: dots, thumb, chips, one triangle |
| `paper` | `#F4F5F1` | light ground (site is light-first) |
| `mist` | `#E3E5DD` | hairline fills, placeholder blocks |
| `ash` | `#595E66` | secondary text |

- The N-mark = 3 shapes: a rounded diagonal bar (ink), a bottom-left triangle (ink), a top-right triangle (**lime**). Every canvas/loader animation derives from this geometry.
- Wordmark: "noirgrid" lowercase on-site; the dot over the i is always lime.
- Type: **Space Grotesk** (display + body, lowercase-leaning), **Space Mono** (labels, numbers, statuses).
- Exactly one dark full-bleed moment per page (the flip-reveal). Never a dark site.
- No gradients, no drop shadows, no rounded cards (radius 0; pills only for buttons). Hairlines separate everything.

## 2. Reference takeaways

- **twohalves.co** — split hero concept; numbered work list (01…) with status tags (live / 2026 / soon) + cursor-following preview; the page "closes like a book" zoom-out on scroll. We take: work-list anatomy, the book/flip reveal.
- **eugeniagrab.com/en** — numbered loader, soft minimal type, line-drawn blooming SVG strokes. We take: the minimal-but-alive feel, line-bloom in About, loader counter.
- **nullmask.io** — lime-on-dark (≈ our palette), line-art cards that animate on hover, custom scrollbar, ">>>" accents, marquee. We take: custom scroll rail, animated capability icons, mono statuses.
- **haoqi.design** — Lenis + 2 WebGL canvases: ripple hero, pixel mouse-trail, pixel-dissolve card hover, canvas element that scales to fill as a transition. We take: ripple (as rings through our dot grid, canvas-2D), pixel trail over the marquee only, pixel-dissolve on work previews.

## 3. The concept: Reactive Split

Left half = **the desk**: everything actionable (intro, quick actions, fields, booking).
Right half = **the grid**: a canvas of dots forming the N-mark that *reacts* to the desk —
field focus → excitement, typing → jitter, button hover → pulse, pointer → water ripples, submit → particles stream away ("the message is sent").
The split is functional, not decorative. On <900px it stacks (grid becomes a band).

## 4. Motion rules

- Eases: `expo.out` (reveals), `power4.inOut` (structural), `back.out(1.6)` only for the cursor bloom + lime triangle landing.
- Durations: 0.6 / 0.95 / 1.4. Staggers: 0.018 char / 0.09 line / 0.12 block.
- Text enters through masks (`.mask-line`, yPercent 116 → 0). Images never fade in — they pixel-resolve or clip open.
- Lenis smooth scroll drives ScrollTrigger via gsap ticker. `scroll-behavior: auto`.
- Animate only transform / opacity / clip-path. Canvases pause when offscreen.
- `prefers-reduced-motion`: no Lenis, no pins, no canvases, final states instantly.

## 5. Page flow

loader (N-mark assembles, counter, ≤2s, sessionStorage-skipped)
→ hero split (desk | grid, ripple on hover)
→ the flip (pinned: hero tilts back in perspective, halves part like doors → dark "work" layer)
→ work list (numbered, status tags, cursor preview with pixel-dissolve, case overlay)
→ marquee bands (lowercase verbs, scroll-velocity speed, pixel trail on pointer)
→ capabilities (4 line-icon cards, icons do their verb on hover)
→ about (short bio + lime line-bloom SVG)
→ contact split (real form → Web3Forms + WhatsApp; grid celebrates submit)
→ footer (giant fitted wordmark, socials, Kigali time, top).

Persistent: custom scroll rail (lime thumb + % readout), custom cursor (ink dot, lime chip labels: view/drag/open), header (n-mark + 3 lowercase links).

## 6. Performance budget

LCP < 2s, JS gz < ~180KB incl. GSAP, one 2D canvas live at a time, dpr ≤ 2, images lazy WebP.
