/* eslint-disable react-refresh/only-export-components -- the mark data and its component belong together. */
// The Sonder mark (D:/Oliver Raiss/RICEY LOGO/Ricey Sonder Mark), on a 100-unit square, viewBox "0 0 100 100".
// Nine places; the centre one is turned and a little larger. Black and white only.
// SONDER above 32 px, SONDER_SMALL (smaller squares, larger diamond) at 32 px and below.
// The centre is drawn as a square of side `diamond` turned 45°, so pages can animate it from a
// plain square (unturned) into the diamond with one transform.
import type { CSSProperties } from 'react'

export type Cut = { size: number; at: readonly [number, number, number]; diamond: number }

export const SONDER: Cut = { size: 15, at: [10, 42.5, 75], diamond: 18.75 }
export const SONDER_SMALL: Cut = { size: 13.793, at: [10, 43.103, 76.207], diamond: 30.345 }

// The order the eight squares light in, as indices into the row-major squares (centre skipped).
export const ORDER: readonly number[] = [4, 0, 7, 2, 5, 1, 6, 3]

export const TURNED = 'rotate(45deg)'
export const unturned = (cut: Cut) => `rotate(0deg) scale(${+(cut.size / cut.diamond).toFixed(4)})`

// Each shape turns and scales about its own centre.
export const ORIGIN: CSSProperties = { transformBox: 'fill-box', transformOrigin: 'center' }

const squares = (cut: Cut) => cut.at.flatMap(y => cut.at.map(x => [x, y] as const)).filter((_, i) => i !== 4)

// The nine shapes. Squares carry data-square={i}; the centre carries data-centre.
export function Shapes({ small, unturned: plain, centre = true }: { small?: boolean; unturned?: boolean; centre?: boolean }) {
  const cut = small ? SONDER_SMALL : SONDER
  const d = cut.diamond
  return (
    <>
      {squares(cut).map(([x, y], i) => <rect key={i} data-square={i} x={x} y={y} width={cut.size} height={cut.size} style={ORIGIN} />)}
      {centre && <rect data-centre x={50 - d / 2} y={50 - d / 2} width={d} height={d}
        style={{ ...ORIGIN, transform: plain ? unturned(cut) : TURNED }} />}
    </>
  )
}

// The mark as inline SVG in currentColor.
export function Mark({ small, className }: { small?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden fill="currentColor">
      <Shapes small={small} />
    </svg>
  )
}
