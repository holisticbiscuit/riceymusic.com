# Sonder Mark Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Moonrise logo everywhere on the site with the Sonder mark, and give it its own animations.

**Architecture:** One module, `src/components/Sonder.tsx`, holds the mark's geometry for both cuts and renders it as nine `<rect>`s (eight squares, and a centre square that a 45° turn makes the diamond). Pages that animate it find the shapes by `data-square` / `data-centre` and use the Web Animations API or CSS transitions with the easings in `src/lib/physics.ts`, as they do for the moon today. Then `Moonrise.tsx` is deleted.

**Tech Stack:** React 19, Vite 8, Tailwind v4, TypeScript, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-16-sonder-mark-design.md`

## Global Constraints

- Black and white only. Master cut above 32 px, small cut at 32 px and below.
- Master: squares 15 units at x/y ∈ {10, 42.5, 75}; diamond centre (50,50), half-diagonal 13.258.
- Small: squares 13.793 at x/y ∈ {10, 43.103, 76.207}; diamond half-diagonal 21.457.
- Every motion uses `EASE_SMOOTH` / `EASE_SNAPPY` from `src/lib/physics.ts`. With `prefers-reduced-motion: reduce`, the mark renders settled (diamond turned) and nothing animates.
- No added chrome around the mark: no captions, counters or hints.
- Work on `react-rebuild`. Do not push and do not touch `master`: publishing waits for the user's "publish".
- Never commit `ARC WEBSITE KIT/`.

## Review Focus

1. Reduced motion: every page shows the settled mark (all nine shapes visible, centre turned), never a hidden or half-built grid. Check with the browser's reduced-motion emulation on Home, Credits and Contact.
2. First painted frame on Home: no flash of the settled mark before the build starts (keep `useLayoutEffect` and `fill: 'backwards'`).
3. Contact status changing mid-transition (idle, then sending, then failed within a second): the centre must turn smoothly from wherever it is, with no jump. Use CSS transitions, which reverse from the current value.
4. SVG transform origin: the centre must turn about its own centre in Chrome, Safari and Firefox. Use `transform-box: fill-box; transform-origin: center` on it.
5. Nav at 28 px and Footer at 24 px use the small cut, and its diamond is still readable.

---

### Task 1: Sonder geometry, components and assets

**Files:**
- Create: `src/components/Sonder.tsx`
- Test: `src/components/Sonder.test.ts`
- Replace (copy from `D:/Oliver Raiss/RICEY LOGO/Ricey Sonder Mark/`): `public/images/favicon-32.png` ← `png/ricey-icon-32.png`, `public/images/favicon-512.png` ← `png/ricey-icon-512.png`, `public/images/apple-touch-icon.png` ← 180×180 resize of `png/ricey-icon-512.png`
- Add: `public/images/ricey-sonder-white.svg`, `public/images/ricey-sonder-small-white.svg` (from `svg/`)
- Delete: `public/images/ricey-mark-white.svg`, `public/images/ricey-mark-small-white.svg`, `public/images/favicon-64.png`. Grep first: none of them may still be referenced.

**Interfaces:**
- Produces:
  - `type Cut = { size: number; at: readonly [number, number, number]; diamond: number }`: `diamond` is the side of the centre square before the turn (half-diagonal × √2).
  - `SONDER: Cut` = `{ size: 15, at: [10, 42.5, 75], diamond: 18.75 }`
  - `SONDER_SMALL: Cut` = `{ size: 13.793, at: [10, 43.103, 76.207], diamond: 30.345 }`
  - `ORDER: readonly number[]`: the scattered order in which squares light, as indices 0–7 into the eight squares (row-major, centre skipped). Use `[4, 0, 7, 2, 5, 1, 6, 3]`.
  - `TURNED = 'rotate(45deg)'` and `unturned(cut: Cut): string` = `rotate(0deg) scale(${cut.size / cut.diamond})`: the centre as a plain square, the same size as the others.
  - `Shapes({ small?: boolean; unturned?: boolean })`: a fragment of nine `<rect>`s. Squares carry `data-square={i}`. The centre carries `data-centre`, is a `cut.diamond`-sided square centred on (50,50), and has style `transformBox: 'fill-box', transformOrigin: 'center', transform: unturned ? unturned(cut) : TURNED`.
  - `Mark({ small?: boolean; className?: string })`: `<svg viewBox="0 0 100 100" aria-hidden fill="currentColor"><Shapes small={small} /></svg>`. Same props as the old `Mark`.

- [ ] **Step 1: Write the failing test** `src/components/Sonder.test.ts`

```ts
import { describe, expect, it } from 'vitest'
import { ORDER, SONDER, SONDER_SMALL, unturned } from './Sonder'

describe('Sonder geometry', () => {
  it('turned centre matches the master file diamond', () => expect(SONDER.diamond / Math.SQRT2).toBeCloseTo(13.258, 2))
  it('turned centre matches the small file diamond', () => expect(SONDER_SMALL.diamond / Math.SQRT2).toBeCloseTo(21.457, 2))
  it('grid is symmetric about 50', () => {
    for (const c of [SONDER, SONDER_SMALL]) expect(c.at[2] + c.size).toBeCloseTo(100 - c.at[0], 3)
  })
  it('unturned centre is the size of a square', () => expect(unturned(SONDER)).toBe('rotate(0deg) scale(0.8)'))
  it('ORDER lights every square once', () => expect([...ORDER].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]))
})
```

- [ ] **Step 2: Run** `npx vitest run src/components/Sonder.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `src/components/Sonder.tsx`** to the Interfaces above. The header comment names the source folder and the README's meaning: "nine places; the centre one is turned and a little larger".
- [ ] **Step 4: Run** `npx vitest run src/components/Sonder.test.ts`. Expected: PASS (5 tests).
- [ ] **Step 5: Swap the asset files** listed above. Do not change `index.html` (the file names stay the same). Then `grep -rn "ricey-mark\|favicon-64" src index.html public` returns nothing.
- [ ] **Step 6: Commit** the module, its test and the image files: "Sonder mark: geometry, components, favicon and icons".

### Task 2: Nav, Footer, Artist

**Files:** Modify `src/components/Nav.tsx`, `src/components/Footer.tsx`, `src/pages/Artist.tsx`

**Interfaces:** Consumes `Mark` and `Shapes` from Task 1.

- [ ] **Step 1: Nav and Footer:** change the import from `./Moonrise` to `./Sonder`. Keep `<Mark small …>` and its sizes.
- [ ] **Step 2: Nav hover:** when the home link is hovered or keyboard-focused, the centre turns a further 90° (`rotate(135deg)`, which looks the same at rest) and turns back on leave. Use a CSS transition on `[data-centre]`, 500 ms, `transitionTimingFunction: EASE_SNAPPY`, inside `motion-safe:` only. A Tailwind arbitrary variant on the link works, e.g. ``group`` plus `[&_[data-centre]]:motion-safe:transition-transform` and `group-hover:[&_[data-centre]]:rotate-[135deg]`. Any equivalent is fine.
- [ ] **Step 3: Artist:** replace the local `Mark`'s body with `<svg viewBox="0 0 100 100" …><Shapes /></svg>`. Keep its `outline` behaviour (fill none, stroke `rgba(255,255,255,0.14)`, `strokeWidth 0.25`). Remove the `MARK` import. The mark is now square rather than 90×56, so reduce the cover width (`w-[clamp(120px,14vw,200px)]`) until it carries the same visual weight next to RICEY. Choose by eye in the browser.
- [ ] **Step 4: Verify:** `npx tsc -b` and `npx eslint src` are clean. In the browser at 1440 and 390 wide, the Nav and Footer marks read as nine places, and the Nav centre turns on hover. Artist's spreads 1 and 2 show the mark and the outline mark.
- [ ] **Step 5: Commit:** "Nav, Footer, Artist: the Sonder mark; Nav centre turns on hover".

### Task 3: Home: the windows light, then one turns

**Files:** Modify `src/pages/Home.tsx`

**Interfaces:** Consumes `Shapes`, `ORDER`, `SONDER`, `TURNED`, `unturned` from Task 1.

- [ ] **Step 1:** Replace the local `Moonrise` component with an `<svg viewBox="10 10 80 80">` (cropped to the ink, so its edges sit on the page grid) containing `<Shapes />`, with a ref to the svg. Remove `DX`, `DY`, `LEN`, `ANGLE`, `CUT`, the mask, the trail and their refs. Rename the session key from `ricey-moonrise` to `ricey-sonder` so returning visitors see the new arrival once.
- [ ] **Step 2: Sequence** in the existing `useLayoutEffect` (only when `play`), with `fill: 'backwards'` on every animation:
  - square `ORDER[k]`: opacity 0→1 and `scale(0.6)`→`none` (`transform-box: fill-box; transform-origin: center`), 700 ms, delay `200 + k*140`, `EASE_SMOOTH`;
  - centre: opacity 0→1 at delay 1320 for 500 ms, held unturned (`unturned(SONDER)`); then `unturned(SONDER)`→`TURNED`, 900 ms, delay 1900, `EASE_SMOOTH`;
  - the two `Name`s: the existing `enter` at delay 2500;
  - set the session key in the centre turn's `onfinish` (keep the private-mode try/catch).
- [ ] **Step 3: Size:** the mark is now square, not 90×50. Set the svg's width inside the lockup so the mark and RICEY read as one lockup, roughly the width of the word RICEY, on both the desktop and the phone layouts. Choose by eye.
- [ ] **Step 4: Update** the file's header comment: "mark and RICEY … One arrival per visit: the windows light one by one, the centre turns, the name."
- [ ] **Step 5: Verify:** `npx tsc -b` and `npx eslint src` are clean. In a new tab (empty sessionStorage) at 1440×900 and 390×844, the full arrival plays with no flash of the settled mark first. Reload: it shows settled. With reduced motion emulated: settled, nothing hidden.
- [ ] **Step 6: Commit:** "Home: the Sonder arrival, windows light then the centre turns".

### Task 4: Credits closing card

**Files:** Modify `src/pages/Credits.tsx`

- [ ] **Step 1:** Replace the local `Moonrise` component and `CUT` with an `<svg viewBox="10 10 80 80" className="w-[clamp(64px,6cqw,96px)]">` holding `<Shapes />`. Replace the `moon` ref with a ref to the svg. Update the header comment's "ends on the Moonrise" to "ends on the mark".
- [ ] **Step 2:** In the effect that fires when `idx === LAST` and not `still`: square `ORDER[k]` fades and scales in (600 ms, delay `k*90`, `EASE_SMOOTH`, `fill: 'backwards'`). The centre goes from `unturned(SONDER)` to `TURNED` (900 ms, delay 800, `EASE_SMOOTH`, `fill: 'backwards'`).
- [ ] **Step 3: Verify:** tsc and eslint are clean. In the browser, swipe or wheel to the last card: the grid builds and the centre turns last. Going back and forward again replays it. With reduced motion: settled.
- [ ] **Step 4: Commit:** "Credits: closing card builds the Sonder mark".

### Task 5: Contact: the centre answers the send

**Files:** Modify `src/pages/Contact.tsx`

- [ ] **Step 1:** Rewrite `Horizon` as an `<svg viewBox="0 -30 100 130">` (room above for the signal line) holding `<Shapes />` for the eight squares and the centre. Drive the centre by status with a CSS transition (not WAAPI, so a status change mid-turn reverses from where it is):

```ts
const CENTRE: Record<Status, { transform: string; opacity: number; ms: number }> = {
  idle:    { transform: unturned(SONDER), opacity: 1,    ms: 1200 },
  sending: { transform: 'rotate(30deg) scale(0.9)', opacity: 1, ms: 2400 },
  sent:    { transform: TURNED, opacity: 1,             ms: 1200 },
  failed:  { transform: unturned(SONDER), opacity: 0.35, ms: 1600 },
}
```

  Apply the transform and opacity to `[data-centre]` with `transitionTimingFunction: EASE_SMOOTH`, inside `motion-safe:` only. Easiest: drop `<Shapes>`' centre and render the centre rect here, using the same geometry. With reduced motion, the transform still changes, just without the transition.
- [ ] **Step 2: Signal line:** keep the existing gradient line. Run it from the diamond's top point (50, 50 − 13.258 − 2) up to y = −26. Keep its 900 ms delay and 1400 ms draw on `sent`.
- [ ] **Step 3: Arrival:** replace the moon-rise arrival with the squares fading in by `ORDER` (500 ms, delay `250 + k*80`, `EASE_SMOOTH`, `fill: 'backwards'`). Skip it under reduced motion. Remove `MOON_Y`, `CUT`, the mask, and the `HILLS`/`MARK`/`MOON` imports. Update the header comment to: "The Sonder mark sits above a hairline form. Sending turns the centre; once sent, it settles as the diamond and a thin signal line draws up into the sky. A failed send turns it back and dims it."
- [ ] **Step 4: Verify:** `npx vitest run src/pages/contact.test.ts` still passes, and tsc and eslint are clean. In the browser with the network to the API blocked: idle shows the plain centre; Send shows it turning; the failed send turns it back and dims it. Let a stub return OK (or patch `fetch` in the console): sent turns it to the diamond and draws the line. Flip statuses quickly: no jumps.
- [ ] **Step 5: Commit:** "Contact: the Sonder centre answers the send".

### Task 6: Remove Moonrise, full checks

**Files:** Delete `src/components/Moonrise.tsx`; update the comment in `src/index.css:5` and `src/main.tsx:14` ("Moonrise" → "Sonder").

- [ ] **Step 1:** Delete `Moonrise.tsx`. Then `grep -rni "moonrise\|MOON\b\|HILLS\|MARK_SMALL" src` returns nothing.
- [ ] **Step 2: Run** `npx tsc -b && npx eslint src && npx vitest run && npm run build`. Expected: all clean, 25 tests passing (20 + 5 new).
- [ ] **Step 3: Browser check** of every page at 1440×900 and 390×844, with the favicon visible in the tab. No Moonrise shapes anywhere.
- [ ] **Step 4: Commit:** "Remove the Moonrise mark".
- [ ] **Step 5:** Update the memory note `redesign-orthearc-direction.md` (or add one): the site mark is now the Sonder mark; Moonrise was retired for resembling another artist's logo and must not come back.
