// About · Diary: an editorial spread. The colour portrait bleeds off the left edge, the story reads as a
// short essay on the right with a drop cap, and its last words return as an Unbounded pull quote
// laid across the image edge. Artist and engineer close the page as two quiet footnotes.
import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router'
import { usePageTitle } from '../lib/usePageTitle'
import { EASE_SMOOTH } from '../lib/physics'

// Word for word from the live About page, split where it puts its emphasis.
const STORY = {
  lead: 'Ricey is a techno and progressive artist and audio engineer based in London.',
  turn: 'What started as a last resort, picking music after failing another subject at school, quickly became something far deeper.',
  close: 'What was meant to be a backup plan turned into',
  emphasis: 'an obsession with sound',
}
const ARTIST = { title: 'The artist', text: 'Techno and progressive music, made in London.', cta: 'Artist', to: '/artist' }
const ENGINEER = { title: 'The engineer', text: 'Truly enhance an artist’s vision. Every mix and master treated with the same precision and care.', cta: 'Services', to: '/services' }

const focus = 'outline-none focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#ecebe8]'

function Arrow() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5 transition-transform duration-200 ease-out group-hover:translate-x-1" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.25">
      <path d="M2 8h11M9 4l4 4-4 4" />
    </svg>
  )
}

function Note({ n }: { n: typeof ARTIST }) {
  return (
    <div data-in>
      <h2 className="mr-[-0.28em] font-wide text-[0.75rem] font-light uppercase tracking-[0.28em] text-white">{n.title}</h2>
      <p className="mt-3 text-[0.9375rem] leading-[1.6] text-white/55">{n.text}</p>
      <Link to={n.to} className={`group -ml-1 mt-2 inline-flex min-h-11 items-center gap-2.5 rounded-sm px-1 text-[0.9375rem] text-[#ecebe8] transition-colors duration-200 hover:text-white ${focus}`}>
        <span className="border-b border-white/25 pb-0.5 transition-colors duration-200 group-hover:border-white/70">{n.cta}</span>
        <Arrow />
      </Link>
    </div>
  )
}

export default function About() {
  usePageTitle('About')
  const root = useRef<HTMLDivElement>(null)

  // One arrival: the portrait surfaces, the essay settles, the quote's two lines slide in from either side.
  useLayoutEffect(() => {
    const el = root.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const go = (t: Element | null, from: string, delay: number, duration = 1100) =>
      t?.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: 'none' }], { duration, delay, easing: EASE_SMOOTH, fill: 'backwards' })
    go(el.querySelector('[data-img]'), 'scale(1.04)', 0, 1300)
    el.querySelectorAll('[data-in]').forEach((t, i) => go(t, 'translateY(12px)', 200 + i * 90, 900))
    go(el.querySelector('[data-q1]'), 'translateX(-28px)', 450, 1000)
    go(el.querySelector('[data-q2]'), 'translateX(28px)', 550, 1000)
  }, [])

  return (
    <div ref={root} className="relative min-h-svh overflow-hidden bg-black font-body text-[#ecebe8] [--g:clamp(20px,5vw,72px)]">
      <h1 className="sr-only">About</h1>

      {/* The portrait: full width on phones, the left half on desktop, running off the page edge. */}
      <div data-img className="relative aspect-[4/5] w-full max-h-[78svh] overflow-hidden lg:absolute lg:left-0 lg:top-0 lg:aspect-auto lg:h-[min(100svh,1000px)] lg:max-h-none lg:w-[calc(50%-12px)]">
        <img src="/images/portrait-tee.webp" alt="Ricey" className="size-full object-cover object-[58%_30%] lg:object-[50%_32%] [mask-image:linear-gradient(to_bottom,#000_55%,transparent)] lg:[mask-image:linear-gradient(to_bottom,#000_62%,transparent),linear-gradient(to_right,#000_78%,transparent)] lg:[mask-composite:intersect]" />
      </div>

      <div className="relative grid gap-x-6 px-[var(--g)] pb-[clamp(56px,9vw,120px)] lg:grid-cols-12 lg:pt-[calc(72px+clamp(32px,6svh,72px))]">
        {/* The essay */}
        <div className="mt-10 max-w-[34rem] text-[clamp(1.125rem,1.35vw,1.25rem)] leading-[1.6] text-[#ecebe8]/80 lg:col-span-5 lg:col-start-7 lg:row-start-1 lg:mt-0">
          <p data-in className="first-letter:float-left first-letter:mr-3 first-letter:mt-[0.12em] first-letter:font-wide first-letter:text-[3.55em] first-letter:font-extralight first-letter:leading-[0.82] first-letter:text-white">
            {STORY.lead} {STORY.turn}
          </p>
          <p data-in className="mt-5">
            {STORY.close} <em className="text-white">{STORY.emphasis}</em>.
          </p>
        </div>

        {/* The pull quote: the emphasis again, laid across the portrait's edge. Decorative repeat. */}
        <p aria-hidden className="-order-1 -mt-[clamp(3.5rem,16vw,6rem)] font-wide text-[clamp(1.625rem,7.4vw,2.75rem)] font-extralight uppercase leading-[1.15] tracking-[0.06em] text-white lg:order-none lg:col-span-7 lg:col-start-6 lg:row-start-2 lg:mt-[clamp(28px,4.5svh,56px)] lg:grid lg:grid-cols-7 lg:gap-x-6 lg:text-[clamp(2.25rem,3.4vw,3.75rem)]">
          <span data-q1 className="block whitespace-nowrap lg:col-span-7">an obsession</span>
          <span data-q2 className="block whitespace-nowrap pl-[22%] lg:col-span-6 lg:col-start-2 lg:pl-0">with sound</span>
        </p>

        {/* The footnotes */}
        <div className="mt-14 grid max-w-[34rem] gap-8 border-t border-white/12 pt-7 sm:grid-cols-2 sm:gap-6 lg:col-span-5 lg:col-start-7 lg:row-start-3 lg:mt-[clamp(28px,4.5svh,56px)] lg:max-w-none">
          <Note n={ARTIST} />
          <Note n={ENGINEER} />
        </div>
      </div>
    </div>
  )
}
