# Design direction — v14 "Printed Spec" (restyle)

**Why the change.** v13 was a near-black dark system with gradient type and glow. Every page looked the same
dark and the same condensed sans, so nothing said "this person has taste". v14 reads like a printed spec sheet
from a product studio: warm paper, a serif that carries the headlines, hairline ink rules, and one signal colour.
It is meant to be noticed on the first screen.

**What changed (CSS tokens and rules in `src/static/restyle.css`, fonts in `src/static/fonts.css`):**
- Type pairing: Instrument Serif (display, italic accents on the key word) + Inter (text) + JetBrains Mono (labels).
  Bricolage is retired. New web fonts: 91 KB total (serif 21 KB + italic 22 KB, Inter 48 KB), under the 100 KB budget.
- Palette: paper `#EEEAE2`, ink `#121014`, graphite `#5C564D`, Merge Blue `#2B3BFF`, footer on ink `#121014`.
  Mint becomes a deep green (`#1D7A52`) so it reads on paper.
- Blocks: square corners, 1px ink rules, hairline offers and stats. Buttons are square and move with an offset
  shadow on hover (ink or blue). The blue field (merge) and the ink footer carry paper type.
- Motion: hover lifts on offers, arrow and underline sweeps on links. All motion sits behind
  `prefers-reduced-motion: no-preference`.

**Kept:** all words, facts, numbers, links, the contact flow and the existing scroll and hero scripts.
The markup in `src/build.mjs` is unchanged except the font preload and the font copy list.

## Concept
A product builder's portfolio told the way his work actually happens: as a commit history.
The home page reads like one branch of a repo, from `init` to `merge`:

1. **init: who I am.** Kinetic headline and a waveform of every 2026 commit day (real data).
2. **proof: seven products.** A pinned, scroll-driven reel. The device stays still while products advance.
3. **log: the year in commits.** Data artwork: a radial year ring of 338 days, coloured by project, that you can tap.
4. **branch: plan your build.** The sentence builder, reimagined. Your sentence checks out a branch, and the plan
   (scoping call, fixed quote, weekly demos, launch) draws itself as commits, then merges into a live link.
5. **merge: let's build it.** A full-bleed blue field with the quote and scoping-call flows.

Case studies are walkthroughs of the product itself: a darkroom stage in the product's colour, a scroll-scrubbed device
walkthrough of real screens with annotated callouts, and one interactive illustration of the product's core flow.

## Research notes (2025–2026 award patterns)
- Awwwards SOTD 2026 (Hearst Exhibit, Jesper Landberg, Mat Voyce). Restrained two-tone paper/graphite palettes.
  Colour comes from the work. Kinetic type that never blocks reading. One signature motion.
- Interop 2026 / Safari 26 brought native CSS scroll-driven animations and cross-document View Transitions to every
  engine. Pinned storytelling no longer needs GSAP or Lenis.
- Juror write-ups favour narrative pacing (scroll is the clock) over stacked cards. This site uses no card grids or bento.

## Palette
| Token | Hex | Use |
|---|---|---|
| Paper | `#EEEAE2` | Ground. Warm bone, like a printed spec sheet |
| Paper 2 | `#E4DFD3` | Bands, inputs |
| Ink | `#121014` | Type, rules, the branch line |
| Graphite | `#5C564D` | Secondary text (5.9:1 on paper) |
| Merge Blue | `#2B3BFF` | The only saturated colour: signal, links and full-bleed "field" moments (paper on blue is 5.5:1) |
| Darkroom | `#0F0F13` | Product stages, where each product's own accent glows |

Project accents appear only inside the work: the reel, the case-study stages and the year ring.

## Type
- **Bricolage Grotesque** (variable: weight 200–800, width 75–100, optical size 12–96), self-hosted and subset to 78 KB.
  Display is set condensed (width 75–82, weight 700–800, tracking −0.04em, leading 0.88) at viewport sizes
  (`clamp(3.2rem, 13vw, 12rem)`). Body runs at width 100, weight 400. The width axis is the kinetic device: the headline
  condenses as you scroll.
- **JetBrains Mono** (subset to 21 KB) for data, labels and "commit" meta: dates, counts, chapter markers.
- No serif italics, no gradients on type.

## Signature motif
**The branch line.** A 2 px ink line with commit nodes. It marks chapters on the home page (a left rail on desktop,
a top progress line on phones). It draws the plan in the builder, steps through the contact flow, and draws the
architecture in each case study. The **commit waveform** (real daily commits) is the hero artwork. The **year ring**
is the ship-log artwork.

## Motion principles
1. **Scroll is the clock.** Pinned sequences (work reel, case-study walkthroughs, manifesto) are scrubbed linearly by
   scroll. They use a 1 KB rAF helper that writes `--p` on sticky sections, plus native `animation-timeline: view()`
   where supported.
2. **Decelerate in, never bounce.** Entrances use `cubic-bezier(.22,1,.36,1)` at 700–900 ms. Hovers take 180 ms.
3. **One signature move per screen.** Everything else stays quiet.
4. **Native first, zero libraries.** No GSAP, Lenis or WebGL. Pages morph through cross-document View Transitions
   (`@view-transition`). The reel's phone becomes the case-study phone.
5. **Reduced motion is a designed state, not a fallback.** Pinned sequences become stacked, fully readable chapters.
   Kinetic type stays at rest, and every step and screen remains visible.
6. **Performance budget.** Fonts 99 KB, no third-party JS on load, images lazy except the hero, Lighthouse mobile 90+.


## v13 — one dark system (Dec 6, 2026)

Paper is retired. One near-black field with depth layers, one signature accent and one restrained secondary.

| Token | Value | Use |
|---|---|---|
| --bg0 | #06070b | deepest: footer, code, merge CTA base |
| --bg | #0a0b10 | page base, hero |
| --bg1 | #0e1017 | raised bands (reel, plan, try, walk, verify) with a faint top light |
| --bg2 | #141722 | cards, panels, inputs |
| --bg3 | #1b1f2d | hover / pressed |
| --line / --line2 / --line3 | rgba(160,172,255,.10/.17/.30) | hairlines, borders, rails |
| --t1 / --t2 / --t3 | #eef0f7 / #bcc2d2 / #8f96a9 | text tiers (AA on every surface; worst 5.5:1) |
| --blue | #3a4bff (hover #5262ff) | Merge Blue: fills, primary buttons, glow (white text 5.8:1) |
| --blue-hi | #9aa5ff | Merge Blue as text/links on dark (7.2:1+) |
| --mint | #5fe3a8 | Signal Mint, the one secondary: live, verified, HEAD |
| --warn / --bad | #f5b454 / #ff8080 | status only |

Rules: product brand colours live only inside each product showcase (home reel, case-study stage + walkthrough). Everywhere else products use one data ramp from Merge Blue to violet (#7cc7ff → #d684e6), always next to the product's name. Sections use --sec (major) and --sec2 (case-study) spacing and one hairline.
