# Sonder mark: replace the Moonrise logo everywhere

## Why
The Moonrise mark's reference was too close to someone else's logo. Ricey's new mark is the
Sonder mark (`D:/Oliver Raiss/RICEY LOGO/Ricey Sonder Mark/`): nine places in a 3×3 grid, the
centre one turned 45° and a little larger. "Everyone you pass on the night walk has a whole life
too, and one of them stands out." Black and white only.

## Goals
- No trace of the Moonrise mark remains on the site: components, SVG files, favicons, icons, comments.
- The Sonder mark replaces it in every place, with animations that tell its story.
- Every motion uses `src/lib/physics.ts` (the iOS physics spec). Reduced motion: the mark sits still, settled.

## Non-goals
- No change to `og-ricey.jpg` (it has no logo).
- No change to page layouts beyond swapping the mark and its animation.
- Publishing waits for the user to say "publish".

## Anti-goals
- Fussy chrome: no captions, counters or hints added around the mark.
- Any moon, hill or ridge shape left behind.

## Assets (from the logo folder)
- Master cut (above 32 px): squares 15 units at 10 / 42.5 / 75, diamond centre (50,50) half-diagonal 13.258.
- Small cut (32 px and below): squares 13.793 at 10 / 43.103 / 76.207, diamond half-diagonal 21.457.
- `svg/ricey-sonder-white.svg`, `svg/ricey-sonder-small-white.svg` replace `public/images/ricey-mark-white.svg`, `ricey-mark-small-white.svg`.
- `png/ricey-icon-32.png`, `png/ricey-icon-512.png` replace `favicon-32.png`, `favicon-512.png`; `apple-touch-icon.png` becomes a 180 px resize of the 512 icon. `favicon-64.png` is unreferenced and is deleted.

## Approaches considered
1. **Nine shapes in one component (picked).** `src/components/Sonder.tsx` exports the geometry
   (eight square positions, the diamond) for both cuts and `<Mark small? />`. The centre is drawn as
   a square rotated 45°, so pages can animate it from plain square to diamond with one transform.
   Pages animate the nine shapes with the Web Animations API, as they animate the moon today.
2. One static path (as shipped in the SVG files). Simplest, but nothing can move independently.
3. Five prototype variants per animation to pick from. The user chose the single design instead.

## Animations (approved)
- **Home, once per visit** (same session key gating as today): the eight squares light up one by
  one in a loose, fixed scattered order, like windows coming on at night. The centre arrives last as
  a plain square, then turns 45° and grows to the diamond size. RICEY fades in under it.
- **Credits closing card:** the grid builds as the card arrives; the centre turns last.
- **Contact:** idle, the centre sits unturned (plain square, same size as the others). Sending: it
  turns slowly. Sent: it settles as the diamond and the thin signal line draws upward. Failed: it
  turns back to a square and dims.
- **Nav:** on hover/focus of the logo, the diamond does one quick quarter turn (snappy spring).
- **Footer, Artist:** static mark (Artist keeps its outline variant, as a stroked Sonder mark).

## Left to the builder
Exact timings, the scattered order, and spring choice per motion, within the physics spec.
