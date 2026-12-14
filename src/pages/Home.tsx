// Home · long exposure: a true 2.39:1 frame centred between equal bars (4:5 on phones), the mark
// and RICEY as one lockup in the dark sky beside the colour portrait. One arrival per visit:
// moonrise, trail, name.
import { useLayoutEffect, useRef, useState } from 'react'
import { HILLS, MARK, MOON } from '../components/Moonrise'
import { EASE_SMOOTH } from '../lib/physics'
import { usePageTitle } from '../lib/usePageTitle'

const KEY = 'ricey-moonrise'
const NAME = 'RICEY'
const DX = -30, DY = 36 // the moon's path: up and to the right, across open sky
const LEN = Math.hypot(DX, DY)
const ANGLE = (Math.atan2(-DY, -DX) * 180) / Math.PI
const CUT = [33.316, 35.053] // the dark gap under each lit ridge, as MARK.moon cuts it

const grain = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`

function shouldPlay() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  try { return !sessionStorage.getItem(KEY) } catch { return false }
}

// The mark, drawn from its parts so the moon can rise behind the hills. Settled, it is MARK exactly.
// The viewBox is cropped to the mark's ink (x 5–95) so its edges line up with the page grid.
function Moonrise({ moon, trail, ridges, className }: {
  moon: React.RefObject<SVGCircleElement | null>; trail: React.RefObject<SVGRectElement | null>; ridges: React.RefObject<SVGGElement | null>; className?: string
}) {
  return (
    <svg viewBox="5 22 90 50" className={`overflow-visible ${className}`} aria-hidden>
      <defs>
        <mask id="g-behind-hills" maskUnits="userSpaceOnUse" x="-50" y="-50" width="200" height="200">
          <rect x="-50" y="-50" width="200" height="200" fill="#fff" />
          {HILLS.map((h, i) => <circle key={h.cx} cx={h.cx} cy={h.cy} r={CUT[i]} fill="#000" />)}
        </mask>
        <linearGradient id="g-trail" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.7" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.8" />
        </linearGradient>
      </defs>
      <g mask="url(#g-behind-hills)">
        <g transform={`translate(${MOON.cx + DX} ${MOON.cy + DY}) rotate(${ANGLE})`}>
          <rect ref={trail} x="0" y={-MOON.r} width={LEN} height={MOON.r * 2} fill="url(#g-trail)"
            style={{ opacity: 0, transformBox: 'view-box', transformOrigin: '0 0' }} />
        </g>
        <circle ref={moon} cx={MOON.cx} cy={MOON.cy} r={MOON.r} fill="#fff" />
      </g>
      <g ref={ridges} fill="#fff">
        <path d={MARK.back} />
        <path d={MARK.front} />
      </g>
    </svg>
  )
}

// RICEY as it sits under the mark: thin, widely spaced capitals; the negative margin cancels the
// tracking after the last letter so the word centres optically.
function Name({ className, nameRef, as: Tag = 'p' }: { className?: string; nameRef?: React.RefObject<HTMLHeadingElement | null>; as?: 'h1' | 'p' }) {
  return <Tag ref={nameRef} aria-hidden className={`mr-[-0.42em] font-wide font-extralight tracking-[0.42em] ${className}`}>{NAME}</Tag>
}

export default function Home() {
  usePageTitle()
  const moon = useRef<SVGCircleElement>(null)
  const trail = useRef<SVGRectElement>(null)
  const ridges = useRef<SVGGElement>(null)
  const nameD = useRef<HTMLHeadingElement>(null)
  const nameM = useRef<HTMLHeadingElement>(null)
  const [play] = useState(shouldPlay)

  // Layout effect: the first painted frame is already the start, never a flash of the settled page.
  useLayoutEffect(() => {
    if (!play || !moon.current || !trail.current || !ridges.current) return
    const enter = (el: Element | null, delay: number, y = 10) =>
      el?.animate([{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }], { duration: 1100, delay, easing: EASE_SMOOTH, fill: 'backwards' })
    ridges.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1000, easing: EASE_SMOOTH })
    const rise = moon.current.animate([{ transform: `translate(${DX}px, ${DY}px)` }, { transform: 'none' }], { duration: 2200, delay: 200, easing: EASE_SMOOTH, fill: 'backwards' })
    trail.current.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 2200, delay: 200, easing: EASE_SMOOTH, fill: 'backwards' })
    trail.current.animate([{ opacity: 0 }, { opacity: 0.9, offset: 0.14 }, { opacity: 0.7, offset: 0.55 }, { opacity: 0 }], { duration: 3600, delay: 200, easing: 'ease-out' })
    enter(nameD.current, 1500)
    enter(nameM.current, 1500)
    rise.onfinish = () => { try { sessionStorage.setItem(KEY, '1') } catch { /* private mode: plays again next visit */ } }
  }, [play])

  return (
    <section className="relative h-svh min-h-[560px] overflow-hidden bg-black font-body text-ink [--g:clamp(20px,5cqw,72px)] [container-type:size]">
      <h1 className="sr-only">Ricey</h1>
      {/* The frame: centred between equal bars; pillarboxed when the screen is too short for it. */}
      <div className="absolute left-1/2 top-1/2 aspect-[4/5] w-[min(100cqw,calc((100cqh-176px)*0.8))] -translate-x-1/2 -translate-y-1/2 overflow-hidden md:aspect-[2.39/1] md:w-[min(100cqw,calc((100cqh-152px)*2.39))]">
        <img src="/images/portrait.webp" alt="Ricey" fetchPriority="high"
          className="absolute inset-x-0 bottom-0 top-[22%] h-[78%] w-full object-cover object-[46%_18%] brightness-[0.86] [mask-image:linear-gradient(to_bottom,transparent,#000_24%)] md:inset-y-0 md:top-0 md:h-full md:right-auto md:w-[62%] md:object-[50%_30%] md:[mask-image:linear-gradient(to_right,#000_58%,transparent_98%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_38%_42%,transparent_35%,rgba(0,0,0,0.7)_100%)]" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: grain }} />
        {/* The lockup: mark over RICEY, in the sky right of the portrait; right edge on the grid. */}
        <div className="absolute right-[var(--g)] top-[5%] flex w-[34%] flex-col items-center md:top-1/2 md:w-[29%] md:-translate-y-1/2">
          <Moonrise moon={moon} trail={trail} ridges={ridges} className="w-full" />
          <Name nameRef={nameD} className="mt-[9%] hidden text-[clamp(1.5rem,2.6cqw,2.75rem)] md:block" />
        </div>
      </div>

      {/* Phones: RICEY sits in the bottom bar, mirroring the nav in the top one. */}
      <div className="absolute inset-x-0 bottom-0 flex h-[calc((100cqh-min(100cqw,calc((100cqh-176px)*0.8))*1.25)/2)] items-center justify-center md:hidden">
        <Name nameRef={nameM} className="text-[clamp(1.25rem,7cqw,1.75rem)]" />
      </div>
    </section>
  )
}
