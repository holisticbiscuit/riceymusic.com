// Home · long exposure: a true 2.39:1 frame centred between equal bars (4:5 on phones), the mark
// and RICEY as one lockup in the dark sky beside the colour portrait. One arrival per visit:
// the windows light one by one, the centre turns, the name.
import { useLayoutEffect, useRef, useState } from 'react'
import { ORDER, SONDER, Shapes, TURNED, unturned } from '../components/Sonder'
import { EASE_SMOOTH } from '../lib/physics'
import { usePageTitle } from '../lib/usePageTitle'

const KEY = 'ricey-sonder'
const NAME = 'RICEY'

const grain = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`

function shouldPlay() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  try { return !sessionStorage.getItem(KEY) } catch { return false }
}

// The mark, cropped to its ink (x 10–90) so its edges line up with the page grid.
const Sonder = ({ mark, className }: { mark: React.RefObject<SVGSVGElement | null>; className?: string }) => (
  <svg ref={mark} viewBox="10 10 80 80" className={`overflow-visible ${className}`} fill="#fff" aria-hidden><Shapes /></svg>
)

// RICEY as it sits under the mark: thin, widely spaced capitals; the negative margin cancels the
// tracking after the last letter so the word centres optically.
function Name({ className, nameRef, as: Tag = 'p' }: { className?: string; nameRef?: React.RefObject<HTMLHeadingElement | null>; as?: 'h1' | 'p' }) {
  return <Tag ref={nameRef} aria-hidden className={`mr-[-0.42em] font-wide font-extralight tracking-[0.42em] ${className}`}>{NAME}</Tag>
}

export default function Home() {
  usePageTitle()
  const mark = useRef<SVGSVGElement>(null)
  const nameD = useRef<HTMLHeadingElement>(null)
  const nameM = useRef<HTMLHeadingElement>(null)
  const [play] = useState(shouldPlay)

  // Layout effect: the first painted frame is already the start, never a flash of the settled page.
  useLayoutEffect(() => {
    const svg = mark.current
    if (!play || !svg) return
    const enter = (el: Element | null, delay: number, y = 10) =>
      el?.animate([{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }], { duration: 1100, delay, easing: EASE_SMOOTH, fill: 'backwards' })
    // The windows light one by one, in a loose order.
    ORDER.forEach((sq, k) => svg.querySelector(`[data-square="${sq}"]`)?.animate(
      [{ opacity: 0, transform: 'scale(0.6)' }, { opacity: 1, transform: 'none' }],
      { duration: 700, delay: 200 + k * 140, easing: EASE_SMOOTH, fill: 'backwards' }))
    // The centre arrives last as a plain square, then turns.
    const centre = svg.querySelector('[data-centre]')
    centre?.animate([{ opacity: 0, transform: unturned(SONDER) }, { opacity: 1, transform: unturned(SONDER) }], { duration: 500, delay: 1320, easing: EASE_SMOOTH, fill: 'backwards' })
    const turn = centre?.animate([{ transform: unturned(SONDER) }, { transform: TURNED }], { duration: 900, delay: 1900, easing: EASE_SMOOTH, fill: 'backwards' })
    enter(nameD.current, 2500)
    enter(nameM.current, 2500)
    if (turn) turn.onfinish = () => { try { sessionStorage.setItem(KEY, '1') } catch { /* private mode: plays again next visit */ } }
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
          <Sonder mark={mark} className="w-[46%]" />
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
