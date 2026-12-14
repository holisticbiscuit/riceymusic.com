# Moonrise redesign: build the picked prototypes into the site

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** riceymusic.com takes the seven picked prototype pages, the Moonrise mark, a monochrome palette, Unbounded + Rethink Sans, and iOS-feel motion, with every current feature still working.

**Architecture:** This is a port, not a rewrite. Each picked prototype file is the spec for its page: copy it into `src/pages/<Page>.tsx` and replace only the prototype-only parts (listed per task) with the site's real data, router and API. Shared chrome is built first by one owner: tokens, fonts, mark, nav, footer, physics. Then the seven pages are ported in parallel, each agent touching only its own page file.

**Tech stack:** React 19, Vite 8, Tailwind v4 (`@theme` in `src/index.css`), react-router 7, `motion` 12, Fontsource (self-hosted fonts, no Google requests), vitest.

**Prototype root (git-ignored, read-only):** `C:\Users\phaseman42\Documents\Ricey Website\.prototypes\_project\src\protos\`. Walkable reference: `http://127.0.0.1:5195/ricey-site/A?c=91911c91`.

| Page | Spec file | Site file |
|---|---|---|
| Home | `home-moon/G.tsx` + `home-moon/data.ts` | `src/pages/Home.tsx` |
| Credits | `credits-moon/G.tsx` + `credits-moon/data.ts`, `streams/data.ts` | `src/pages/Credits.tsx` |
| Artist | `artist-moon/B.tsx` + `artist-moon/data.ts` | `src/pages/Artist.tsx` |
| Before / After | `ba-moon/C.tsx` + `ba-moon/data.ts` | `src/pages/BeforeAfter.tsx` |
| Services | `services-moon/F.tsx` + `services-moon/data.ts` | `src/pages/Services.tsx` |
| About | `about-moon/F.tsx` + `about-moon/data.ts` | `src/pages/About.tsx` |
| Contact | `contact-moon/F.tsx` + `contact-moon/data.ts` | `src/pages/Contact.tsx` |
| Nav (all pages) | `credits-moon/nav.tsx` | `src/components/Nav.tsx` |

**Hard rules**
- Worlds stays as it is, apart from the black loading screen already made.
- The Admin keeps working. It recolours through the tokens only.
- Artist plays only `years-excerpt.mp3`, never the full track.
- Nothing is pushed. Publishing waits for the user to say "publish".

---

## Chunk 1: Prep and foundation (serial, one owner)

### Task 0: Branch

- [ ] Commit the open work on `react-rebuild`: `src/pages/Worlds.tsx` (black loading screen) and `docs/ios-feel-physics-spec.txt`.
- [ ] `git switch -c moonrise`. All redesign commits go here, so a "publish" of `react-rebuild` can't ship half a redesign.

### Task 1: Fonts and monochrome tokens

**Files:** `package.json`, `src/main.tsx`, `src/index.css`

- [ ] `npm i @fontsource-variable/unbounded @fontsource-variable/rethink-sans`
- [ ] Import `@fontsource-variable/unbounded/wght.css` and `@fontsource-variable/rethink-sans/wght.css` (plus the italic file if the package ships one) in `src/main.tsx`. Keep the old font imports while Worlds, Admin and NotFound still use them.
- [ ] Changes in `src/index.css` `@theme`:
  - `--font-wide: "Unbounded Variable", sans-serif;` (new).
  - `--font-body: "Rethink Sans Variable", -apple-system, sans-serif;`
  - `--color-ink: #ecebe8;`
  - The scarf tokens become greys, so the Admin and anything else still using them turns monochrome with no further edits:
    - `--color-scarf: #1a1a1a`
    - `--color-scarf-deep: #000000`
    - `--color-scarf-lift: #3a3a3a`
    - `--color-scarf-text: #a3a3a3`
  - Update the header comment.
- [ ] The ported pages use `font-['Unbounded']` and `font-['Rethink_Sans']`. Fontsource registers these as "… Variable", so those names would silently fall back. Every port replaces them with `font-wide` and `font-body`.
- [ ] Verify in the browser: `document.fonts.check('200 16px "Unbounded Variable"')` returns true.

### Task 2: Physics constants (TDD)

**Files:** Create `src/lib/physics.ts` and `src/lib/physics.test.ts`.

The source is `docs/ios-feel-physics-spec.txt`. Page scrolling stays native, because the browser already has the deceleration and rubber band. The constants drive transitions and custom gestures.

```ts
// src/lib/physics.ts: iOS-feel constants (docs/ios-feel-physics-spec.txt).
export const DECEL_NORMAL = 0.998 // per ms
export const DECEL_FAST = 0.99
export const RUBBER_C = 0.55
export const PAN_SLOP = 10 // px

// Where a fling lands: pos + v·r/(1−r). v in px/ms.
export const project = (pos: number, v: number, rate = DECEL_NORMAL) => pos + (v * rate) / (1 - rate)
// Resistance past an edge: x = travel past the edge, d = size on that axis.
export const rubber = (x: number, d: number) => Math.sign(x) * (1 - 1 / ((Math.abs(x) * RUBBER_C) / d + 1)) * d

// motion springs (duration/bounce API).
export const SMOOTH = { type: 'spring', duration: 0.5, bounce: 0 } as const
export const SNAPPY = { type: 'spring', duration: 0.5, bounce: 0.15 } as const
export const BOUNCY = { type: 'spring', duration: 0.5, bounce: 0.3 } as const

// The same springs as a CSS/WAAPI easing: sample the analytic spring into linear().
// stiffness = (2π/d)², damping = 4π(1−bounce)/d, mass 1.
export function springEasing(duration = 0.5, bounce = 0, steps = 40) {
  const k = (2 * Math.PI / duration) ** 2, c = (4 * Math.PI * (1 - bounce)) / duration
  const w0 = Math.sqrt(k), z = c / (2 * w0)
  const x = (t: number) => {
    if (z < 1) { const wd = w0 * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t)) }
    return 1 - Math.exp(-w0 * t) * (1 + w0 * t) // critically damped (bounce 0)
  }
  const pts = Array.from({ length: steps + 1 }, (_, i) => +x((i / steps) * duration).toFixed(4))
  pts[steps] = 1
  return `linear(${pts.join(', ')})`
}
export const EASE_SMOOTH = springEasing(0.5, 0)
export const EASE_SNAPPY = springEasing(0.5, 0.15)
export const NAV_MS = 350, DEFAULT_MS = 250
```

- [ ] Write the tests:
  - `rubber(0, 400) === 0`;
  - `rubber` is monotonic and always below `d` (try x = 10000, d = 400);
  - `rubber(-50, 400) === -rubber(50, 400)`;
  - `project(0, 1)` ≈ 499 at 0.998;
  - `springEasing(0.5, 0)` starts with `linear(0,` and ends with `1)`;
  - with bounce 0.3 the samples overshoot 1 somewhere; with bounce 0 they never exceed 1.
- [ ] Run `npx vitest run src/lib/physics.test.ts` and confirm it fails. Implement, then confirm it passes.
- [ ] Commit.

**How every port applies it:**
- Replace each `cubic-bezier(0.22, 1, 0.36, 1)` / `EASE` used for arrivals and state changes with `EASE_SMOOTH`, timed at 500 ms or longer. Long arrivals such as the moonrise keep their own length.
- Press feedback uses `DEFAULT_MS`.
- Custom gestures (the Darkroom divider, Liner notes spreads, the Corridor wheel/swipe, waveform scrub) use `rubber()` at their edges and `project()` to choose where a release lands. They also follow the interrupt rules: a touch stops the animation at its current value, and the next move starts from there.

### Task 3: Moonrise mark, logo files, favicon

**Files:**
- Create `src/components/Moonrise.tsx`.
- Add to `public/images/`: `ricey-mark-white.svg`, `ricey-mark-small-white.svg`, `favicon-32.png`, `favicon-512.png`, `apple-touch-icon.png`.
- Modify `index.html`.

- [ ] `Moonrise.tsx` exports `MARK`, `MARK_SMALL`, `MOON` and `HILLS` (copied from `home-moon/data.ts`). It also exports `<Mark small? className>`, which draws the mark as an inline SVG.
- [ ] Ported pages import these instead of `../home-moon/data`.
- [ ] Copy the logo files from `D:\Oliver Raiss\RICEY LOGO\Ricey Moonrise Mark\svg` and `\png`:
  - `ricey-icon-32.png` becomes the favicon;
  - `ricey-icon-512.png` becomes the large icon;
  - make a 180 px `apple-touch-icon.png` with `ffmpeg -i ricey-icon-512.png -vf scale=180:180`.
- [ ] Point `index.html`'s icon links at the new files. Leave the old favicon files in place.

### Task 4: Nav, Footer, layout chrome

**Files:**
- Modify `src/components/Nav.tsx`, `src/components/Footer.tsx`, `src/App.tsx`, `src/components/PageShell.tsx`.

- [ ] **Nav:** rebuild `Nav.tsx` from `credits-moon/nav.tsx` (MoonNav look: mark + RICEY lockup, quiet links, Contact pill).
  - Use the site's real router: `NavLink` to `/credits`, `/artist`, `/before-after`, `/services`, `/about`, `/worlds`, `/contact`, with `aria-current` from the router, and `/` on the lockup.
  - For phones, keep the existing `Nav.tsx` menu behaviour (focus, Escape, scroll lock) restyled. Don't add `@base-ui/react`.
  - Home G has its own nav with a Base UI menu. Home uses this shared Nav instead.
- [ ] **Footer:** keep it on inner pages, because the socials and email must stay reachable. Make it monochrome and minimal: a hairline top border, mark, Instagram, SoundCloud, email, at `text-white/50`. Home and Worlds stay bare.
- [ ] **App:** change both Suspense fallbacks to `bg-black`. Keep the grain as it is (except on Worlds), since it's monochrome already.
- [ ] **PageShell:** NotFound is still its only user. Remove the blue glow and make the title `font-wide font-extralight uppercase tracking-[0.3em]`.
- [ ] Run `npx tsc -b && npx eslint src && npx vitest run`, all passing. Commit.

---

## Chunk 2: Pages (parallel: one agent per page, own file only)

**What every page port does:**

1. Copy the spec file over the site file. Keep `export default function <Page>()` and `usePageTitle('<Title>')`, and make sure the page has one `h1`.
2. Remove the `font()` import and call; fonts come from Task 1. Then change `font-['Unbounded']` to `font-wide` and `font-['Rethink_Sans']` to `font-body`.
3. Remove `useHints` and the replay control, plus every `data-shoot`.
4. Remove `<MoonNav />`; the layout renders the Nav. Leave 72 px at the top where the page relied on it.
5. Replace `@project/…` imports and the `PUBLIC` prefix with site imports (`../content`, `../lib/…`, `../data/…`) and `/images/…` URLs. Replace `../home-moon/data` with `../components/Moonrise`.
6. Change hash hrefs to router `<Link to="/…">`. In-page anchors such as `#before-after` inside Services stay as hashes, but only if their target id exists on the same page.
7. Change the root's `h-full`/`min-h-full` to `min-h-svh`. Where `cqw` or `container-type:size` sizes against the frame, keep it on a wrapper sized `h-svh` (Home and Credits are full-screen frames).
8. Apply physics as in Task 2.
9. Keep the reduced-motion still path.
10. Before reporting, run `npx tsc -b`, then compare `localhost:5173/<route>` with the spec route at 1440×900 and 390×844.

### Task 5: Home

- `portrait` comes from `/images/portrait.webp`.
- Use the shared Nav (drop G's own nav and the Base UI menu).
- The moonrise plays once per visit: keep `sessionStorage` key `ricey-moonrise-G`, renamed to `ricey-moonrise`.
- No footer.

### Task 6: Credits

- Data comes from the site's real source, the same one `src/pages/Credits.tsx` uses today: the credits list from the API with its fallback, plus `useStreams()` for the counts and total. Don't use the 9 Dec snapshot in `streams/data.ts`. Bring `rolesOf`, `yearOf`, `short` and `fmt` into the page or into `src/lib/credits.ts` if missing.
- Keep the existing fallback: when the stream service is down, the page uses the built-in numbers.
- Corridor wheel/swipe/keys must work on a real scrolling page. Bind them to the frame element (not `window`) and let the page scroll past the frame.

### Task 7: Artist

- Data comes from `../content`, `../data/years-peaks.json` and `../lib/credits`, as `artist-moon/data.ts` already maps it.
- Audio is `years-excerpt.mp3` only.
- Keep the user's removals: no "Progressive house", no "Excerpt" label, no "01 / 05".
- The spread drag uses `rubber()` and `project()`.

### Task 8: Before / After

- Use `useAB`, `warm`, `shownPeaks`, `fmt`, `tracksIn` and `ACTIVE_MODES` from `../lib/ab` and `../lib/abEngine`, and track URLs straight from `AB_TRACKS`, without the `PUBLIC` prefix.
- Keep the fine-peaks waveform (`peaksOf`, `useFine`, `Plate`).
- Keep every user removal, and the Space and A/B keys.
- The divider drag uses `rubber()` at its ends.

### Task 9: Services

- Prices use the site's existing rule (`RATES` in `src/content.ts` and the `quote` logic in today's `Services.tsx`).
- Move the `console.assert` checks into `src/pages/services.test.ts` (or `src/lib/quote.test.ts` if the quote rule moves to `src/lib/quote.ts`):
  - `quote('stems',1,41) === 490`
  - `quote('mixmaster',3,1) === 900`
  - `quote('master',12,1) === 960`
- No limit on tracks or stems, and the counts can be typed.
- `#contact` CTAs become `<Link to="/contact">`.

### Task 10: About

- Use the exact copy from `about-moon/data.ts` (word for word from today's About).
- The Artist and Services notes link to `/artist` and `/services`.

### Task 11: Contact

- Replace `simulateSend` with the real send from today's `Contact.tsx`:
  - `fetch(\`${API_URL}/contact\`, { method: 'POST', body: JSON.stringify({ name, email, track, service, link, note, website }) })`.
  - Keep the `website` honeypot in the payload.
  - With no `API_URL`, keep the `mailto` fallback.
  - Map errors the same way ("Failed to fetch" becomes "It didn’t send. Check your connection.").
- The failure state shows the reason and "Send it from your email app instead", and the moon sinks back.
- Remove the prototype's "fail" track-title hook.
- Add `src/pages/contact.test.ts` for `ready()` and `missingHint()`, or for the extracted helpers.

---

## Chunk 3: Cleanup and verification

### Task 12: Dead code

- [ ] For each of `Light`, `Pill`, `CreditTile`, `CreditGrid`, `Wave`, `Playback`, `PlayButton` and the old font imports: delete it only if `grep -rn` shows no importer, Worlds and Admin included.
- [ ] Keep `eyebrow`, `glass`, `font-heading` and the like in CSS if Worlds, Admin or NotFound still use them.

### Task 13: Verify (all must pass before reporting)

- [ ] `npx tsc -b && npx eslint src && npx vitest run && npm run build`, all green.
- [ ] For each page, compare the site with its prototype at 1440×900 and 390×844.
- [ ] Check the phone menu: open, Escape, link.
- [ ] Deep-link refresh on `/credits`.
- [ ] Reduced motion renders the still versions.
- [ ] Real audio plays on Artist and Before/After.
- [ ] Services: Stem mastering × 41 = £490 on the page.
- [ ] Contact: the payload looks right in network inspection. Don't send for real without telling the user, because a send lands in their inbox. Force the failure path by pointing at an unreachable `API_URL` locally.
- [ ] Admin opens, shows monochrome, and logs in to the form.
- [ ] Worlds is unchanged.
- [ ] Code review by a superpowers:code-reviewer subagent against this plan.
- [ ] Report to the user. Nothing is published until they say "publish".
