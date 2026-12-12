# Design direction — v15 "Proof"

## Concept
A freelance builder's portfolio set like a printed proof sheet: warm paper, ink, one Vermilion; product work shown on dark ink islands so each product's own colour glows; it replaces v13's all-dark system because the dark theme read like every other dev portfolio and hid the products' colours, and a light editorial page is noticed at first glance.

## Palette
| Token | Value | Use |
|---|---|---|
| --bg0 | #16140F | ink |
| --bg | #F3EFE6 | paper |
| --bg1 | #ECE6D9 | band |
| --bg2 | #FBF9F4 | card/panel/input |
| --bg3 | #E4DDCD | hover |
| --line | rgba(22,20,15,.12) | hairline |
| --line2 | rgba(22,20,15,.20) | border |
| --line3 | rgba(22,20,15,.38) | rail |
| --t1 | #16140F | text on paper |
| --t2 | #3F3A31 | secondary |
| --t3 | #6A6355 | tertiary |
| --blue | #D23A16 | vermilion fill |
| --blue-2 | #B53010 | fill hover |
| --blue-d | #9E2A0E | fill pressed |
| --blue-hi | #B0300F | text/links |
| --glow | rgba(210,58,22,.28) | accent |
| --mint | #1C7A50 | live/verified |
| --warn | #A86200 | warning |
| --bad | #B3261E | error |

Ink islands (reel, walkthrough, verify, stage, code, footer): --bg0 #0F0E0A, --bg #16140F, --bg1 #1C1A15, --bg2 #24211B, --bg3 #2E2A22; --line rgba(243,239,230,.12); --t1 #F3EFE6; --t2 #D3CBBB; --t3 #A69E8E; --mint #5FD69B; --blue-hi #FF8A66.

## Type
Instrument Serif 400 normal + italic for display, sizes from the notes; Bricolage for body at width 100; JetBrains Mono for labels, uppercase .08em; the serif italic chapter word as the signature; font budget: the serif adds about 43 KB, two files of 21 KB and 22 KB.

## Shape and space
4px radius, hairlines, offset-shadow hover, spacing tokens.

## Motion
clip-path wipe entrances 800ms on cubic-bezier(.22,1,.36,1), 180ms hovers, native scroll-driven where already used, no libraries, reduced motion = everything visible and still.

## What stays
all words, facts, numbers, links, the contact flow, the branch-line motif, the year ring, the reel and walkthroughs.
