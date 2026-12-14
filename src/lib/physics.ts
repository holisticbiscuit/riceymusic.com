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
