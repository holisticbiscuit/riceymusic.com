// B · Liner notes: the Artist page as a gatefold booklet. On desktop five spreads sit side by side
// and you turn them (wheel, drag, arrow keys, prev/next, contents); on phones they stack. Spread 3
// is Side A: the Years excerpt is the needle drop, and the record turns while it plays.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { MARK } from '../components/Moonrise'
import { INSTAGRAM, PLAYLIST, RELEASE, SOUNDCLOUD, SUPPORT } from '../content'
import { SEED } from '../lib/credits'
import { useVolume } from '../lib/abEngine'
import { usePageTitle } from '../lib/usePageTitle'
import { DEFAULT_MS, EASE_SMOOTH, project, rubber } from '../lib/physics'
import yearsPeaks from '../data/years-peaks.json'

const fmt = (s: number) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00')

const NAME = 'RICEY'
const portrait = '/images/portrait-tee.webp'
const STATEMENT = 'Dark, immersive progressive house, made between thought and feeling.'
const release = RELEASE
// The 46-second Years excerpt: the only audio the label allows on the site. Never the full track.
const EXCERPT = '/audio/years-excerpt.mp3'
const peaks = yearsPeaks as number[]
const support = SUPPORT
const playlist = PLAYLIST
const socials = [
  { name: 'Instagram', url: INSTAGRAM },
  { name: 'SoundCloud', url: SOUNDCLOUD },
]
// Releases Ricey wrote or produced, newest first.
const productions = SEED.filter(c => c.roles.includes('Composer') || c.roles.includes('Producer'))

// The four type sizes, and nothing else.
const DISPLAY = 'font-wide font-extralight text-[clamp(2rem,3.4vw,3.25rem)] leading-[1.15]'
const TITLE = 'text-[1.25rem] leading-snug'
const BODY = 'text-[0.9375rem] leading-relaxed'
const LABEL = 'font-wide font-light text-[0.6875rem] uppercase tracking-[0.28em]'

const EASE = EASE_SMOOTH
const KEY = 'ricey-artist'
const SPREADS = ['Cover', 'Notes', 'Side A', 'Credits', 'Thanks']
const focus = 'outline-none focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#ecebe8]'
const link = `inline-flex min-h-11 items-center border-b border-white/20 text-[#ecebe8] transition-colors duration-200 [@media(hover:hover)]:hover:border-white/70 ${focus}`
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const month = (d: string) => new Date(d).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })

function Chevron({ left }: { left?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.4} aria-hidden>
      <path d={left ? 'M14.5 6l-6 6 6 6' : 'M9.5 6l6 6-6 6'} />
    </svg>
  )
}

function Mark({ className, outline }: { className?: string; outline?: boolean }) {
  return (
    <svg viewBox="5 22 90 56" className={className} aria-hidden
      fill={outline ? 'none' : '#fff'} stroke={outline ? 'rgba(255,255,255,0.14)' : 'none'} strokeWidth={0.25}>
      <path d={MARK.moon} /><path d={MARK.back} /><path d={MARK.front} />
    </svg>
  )
}

// One spread: two facing pages with the fold between them. Stacked on phones.
function Spread({ name, children, className = '' }: { name: string; children: React.ReactNode; className?: string }) {
  return (
    <section aria-label={name} className={`relative border-t border-white/10 md:grid md:h-full md:w-full md:shrink-0 md:snap-start md:snap-always md:grid-cols-2 md:border-0 md:pb-[88px] md:pt-[72px] ${className}`}>
      <div aria-hidden className="pointer-events-none absolute bottom-[88px] left-1/2 top-[72px] z-10 hidden w-24 -translate-x-1/2 bg-[linear-gradient(90deg,transparent,rgba(0,0,0,0.35)_46%,rgba(0,0,0,0.6)_50%,rgba(255,255,255,0.03)_54%,transparent)] md:block" />
      <div aria-hidden className="pointer-events-none absolute bottom-[88px] left-1/2 top-[72px] z-10 hidden w-px bg-white/10 md:block" />
      {children}
    </section>
  )
}

// One page: a running head at the top, the folio at the foot, the content centred between.
function Page({ head, folio, side, children }: { head: string; folio: number; side: 'l' | 'r'; children: React.ReactNode }) {
  return (
    <div className={`flex min-h-0 flex-col px-[var(--g)] py-12 md:h-full md:py-7 ${side === 'l' ? 'md:pr-[var(--i)]' : 'md:pl-[var(--i)]'}`}>
      <p className={`${LABEL} text-white/55 ${side === 'r' ? 'md:text-right' : ''}`}>{head}</p>
      <div className="flex min-h-0 flex-1 flex-col justify-center pt-8 md:pt-0">{children}</div>
      <p className={`${LABEL} hidden tabular-nums text-white/40 md:block ${side === 'r' ? 'text-right' : ''}`}>{folio}</p>
    </div>
  )
}

function useExcerpt() {
  const el = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState(false)
  const [t, setT] = useState(0)
  const [d, setD] = useState(0)
  const [vol, setVol] = useVolume()
  useEffect(() => {
    const a = new Audio(EXCERPT)
    a.preload = 'metadata'
    el.current = a
    const tu = () => setT(a.currentTime)
    const lm = () => setD(a.duration)
    const en = () => setPlaying(false)
    a.addEventListener('timeupdate', tu)
    a.addEventListener('loadedmetadata', lm)
    a.addEventListener('ended', en)
    return () => {
      a.pause()
      a.removeEventListener('timeupdate', tu)
      a.removeEventListener('loadedmetadata', lm)
      a.removeEventListener('ended', en)
    }
  }, [])
  // Squared, so the slider feels even to the ear.
  useEffect(() => { if (el.current) el.current.volume = vol * vol }, [vol])
  const toggle = () => {
    const a = el.current
    if (!a) return
    if (a.paused) { void a.play().catch(() => setPlaying(false)); setPlaying(true) } else { a.pause(); setPlaying(false) }
  }
  const seek = (r: number) => {
    const a = el.current
    if (a && isFinite(a.duration)) { a.currentTime = Math.max(0, Math.min(1, r)) * a.duration; setT(a.currentTime) }
  }
  return { playing, t, d, vol, setVol, toggle, seek }
}

// The record half out of its sleeve; it slides out further and turns while the excerpt plays.
function Record({ playing }: { playing: boolean }) {
  return (
    <div className="relative aspect-[1.4/1] w-full max-w-[560px]">
      <div className="absolute left-[14%] top-[2%] h-[96%] transition-transform duration-[900ms] motion-reduce:transition-none" style={{ aspectRatio: '1', transform: playing ? 'translateX(22%)' : 'none', transitionTimingFunction: EASE }}>
        <div className="absolute inset-0 rounded-full bg-[repeating-radial-gradient(circle,#161616_0_1px,#070707_1px_3px)] ring-1 ring-white/15 motion-safe:animate-[spin_1.8s_linear_infinite]" style={{ animationPlayState: playing ? 'running' : 'paused' }}>
          <img src={release.art} alt="" className="absolute inset-[33%] size-[34%] rounded-full object-cover" />
          <span className="absolute left-1/2 top-1/2 size-[2.5%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-black" />
        </div>
        <div className="pointer-events-none absolute inset-0 rounded-full bg-[conic-gradient(from_30deg,transparent,rgba(255,255,255,0.07)_12%,transparent_25%,transparent_50%,rgba(255,255,255,0.05)_62%,transparent_75%)]" />
        {/* The tonearm: rests off the record, drops onto it with the needle. */}
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full overflow-visible transition-transform duration-700 motion-reduce:transition-none" style={{ transformOrigin: '98% 4%', transform: playing ? 'rotate(0deg)' : 'rotate(-26deg)', transitionTimingFunction: EASE }} aria-hidden>
          <circle cx="98" cy="4" r="3.2" fill="none" stroke="#ecebe8" strokeOpacity="0.5" strokeWidth="0.6" />
          <path d="M98 4 L90 44 L78 66" fill="none" stroke="#ecebe8" strokeOpacity="0.7" strokeWidth="0.8" strokeLinecap="round" />
          <rect x="74.5" y="64" width="6" height="4" rx="0.6" fill="#ecebe8" fillOpacity="0.8" transform="rotate(30 77.5 66)" />
        </svg>
      </div>
      <img src={release.art} alt="Years cover art" className="absolute left-0 top-0 aspect-square h-full rounded-[2px] object-cover shadow-[12px_0_32px_rgba(0,0,0,0.7)]" />
    </div>
  )
}

function Player({ p }: { p: ReturnType<typeof useExcerpt> }) {
  const down = useRef(false)
  const at = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    p.seek((e.clientX - r.left) / r.width)
  }
  const progress = p.d ? p.t / p.d : 0
  return (
    <div>
      <div className="flex items-center gap-4">
        <button type="button" onClick={p.toggle} aria-label={p.playing ? 'Pause' : 'Play the Years excerpt'}
          className={`grid size-14 shrink-0 place-items-center rounded-full bg-[#ecebe8] text-black transition-transform active:scale-95 ${focus}`} style={{ transitionDuration: `${DEFAULT_MS}ms` }}>
          <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
            {p.playing ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5.2v13.6L19 12z" />}
          </svg>
        </button>
        <div role="slider" tabIndex={0} aria-label="Seek" aria-valuemin={0} aria-valuemax={Math.round(p.d) || 46}
          aria-valuenow={Math.round(p.t)} aria-valuetext={`${fmt(p.t)} of ${fmt(p.d)}`}
          className={`flex h-12 min-w-0 flex-1 cursor-pointer touch-none items-center gap-px rounded-sm ${focus}`}
          onPointerDown={e => { down.current = true; e.currentTarget.setPointerCapture(e.pointerId); at(e) }}
          onPointerMove={e => { if (down.current) at(e) }}
          onPointerUp={() => { down.current = false }}
          onKeyDown={e => {
            if (e.key === 'ArrowRight') { e.preventDefault(); p.seek(progress + 0.05) }
            if (e.key === 'ArrowLeft') { e.preventDefault(); p.seek(progress - 0.05) }
          }}>
          {peaks.map((v, i) => (
            <span key={i} className={`min-w-0 flex-1 rounded-full ${i % 2 ? 'max-sm:hidden' : ''} ${i / peaks.length < progress ? 'bg-[#ecebe8]' : 'bg-white/20'}`}
              style={{ height: `${Math.max(6, Math.sqrt(v) * 100)}%` }} />
          ))}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between pl-[72px]">
        <span className={`${LABEL} tabular-nums text-white/55`}>{fmt(p.t)} / {fmt(p.d || 46)}</span>
        <label className="-mr-1 flex items-center gap-2">
          <span className={`${LABEL} text-white/55`}>Vol</span>
          <input type="range" min={0} max={1} step={0.01} value={p.vol} aria-label="Volume" onChange={e => p.setVol(Number(e.target.value))}
            className={`h-11 w-24 cursor-pointer accent-[#ecebe8] ${focus}`} />
        </label>
      </div>
    </div>
  )
}

export default function Artist() {
  usePageTitle('Artist')
  const scroller = useRef<HTMLDivElement>(null)
  const coverR = useRef<HTMLDivElement>(null)
  const coverL = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(0)
  const player = useExcerpt()

  // Horizontal only while the spreads sit side by side (desktop); phones scroll the stack.
  const flat = () => { const el = scroller.current; return !!el && el.scrollWidth > el.clientWidth + 1 }
  const go = useCallback((n: number) => {
    const el = scroller.current
    if (!el) return
    el.style.scrollSnapType = ''
    el.scrollTo({ left: Math.max(0, Math.min(SPREADS.length - 1, n)) * el.clientWidth, behavior: reduced() ? 'auto' : 'smooth' })
  }, [])

  // The one arrival: the gatefold opens on the cover. Once a session, never with reduced motion.
  useLayoutEffect(() => {
    let first = false
    try { first = !sessionStorage.getItem(KEY) } catch { /* private mode */ }
    if (!first || reduced()) return
    const wide = matchMedia('(min-width: 768px)').matches
    coverL.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1400, easing: EASE, fill: 'backwards' })
    const open = coverR.current?.animate(
      wide ? [{ opacity: 0, transform: 'perspective(2200px) rotateY(-70deg)' }, { opacity: 1, transform: 'none' }] : [{ opacity: 0 }, { opacity: 1 }],
      { duration: 1600, delay: 250, easing: EASE, fill: 'backwards' })
    bar.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 1200, easing: EASE, fill: 'backwards' })
    if (open) open.onfinish = () => { try { sessionStorage.setItem(KEY, '1') } catch { /* plays again */ } }
  }, [])

  useEffect(() => {
    const el = scroller.current
    if (!el) return
    let lock = 0
    // One spread per wheel gesture; horizontal trackpad swipes and pinch-zoom pass through.
    const wheel = (e: WheelEvent) => {
      if (!flat() || e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return
      // Past the first or last spread (or once the page has scrolled down), the page scrolls on to the footer.
      const next = Math.round(el.scrollLeft / el.clientWidth) + Math.sign(e.deltaY)
      if (window.scrollY > 0 || next < 0 || next > SPREADS.length - 1) return
      e.preventDefault()
      if (Date.now() < lock || Math.abs(e.deltaY) < 4) return
      lock = Date.now() + 750
      go(next)
    }
    const key = (e: KeyboardEvent) => {
      if (!flat() || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return
      const t = e.target as HTMLElement
      if (t.closest('input,textarea,[role=slider],iframe')) return
      e.preventDefault()
      go(Math.round(el.scrollLeft / el.clientWidth) + (e.key === 'ArrowRight' ? 1 : -1))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', key)
    return () => { el.removeEventListener('wheel', wheel); window.removeEventListener('keydown', key) }
  }, [go])

  // Drag to turn (mouse only; touch and trackpads scroll natively).
  // Past the first or last spread the strip follows with rubber-band resistance; on release a fling
  // is projected to where it would land and the nearest neighbouring spread takes it.
  const drag = useRef<{ x: number; left: number; moved: boolean; px: number; pt: number; v: number } | null>(null)
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = scroller.current
    if (!el || e.pointerType !== 'mouse' || e.button !== 0 || !flat()) return
    if ((e.target as HTMLElement).closest('a,button,input,iframe,[role=slider]')) return
    e.preventDefault()
    // A touch stops the spring-back where it is, and the drag starts from there.
    const off = new DOMMatrix(getComputedStyle(el).transform).m41
    el.getAnimations().forEach(a => a.cancel())
    el.scrollTo({ left: el.scrollLeft, behavior: 'auto' })
    el.style.transform = off ? `translateX(${off}px)` : ''
    drag.current = { x: e.clientX - off, left: el.scrollLeft, moved: false, px: e.clientX, pt: e.timeStamp, v: 0 }
    el.setPointerCapture(e.pointerId)
  }
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current, el = scroller.current
    if (!d || !el) return
    const dx = e.clientX - d.x
    if (!d.moved && Math.abs(dx) < 6) return
    d.moved = true
    if (e.timeStamp > d.pt) d.v = (e.clientX - d.px) / (e.timeStamp - d.pt)
    d.px = e.clientX; d.pt = e.timeStamp
    el.style.scrollSnapType = 'none'
    const max = el.scrollWidth - el.clientWidth, want = d.left - dx
    const over = want < 0 ? want : want > max ? want - max : 0
    el.scrollLeft = want - over
    el.style.transform = over ? `translateX(${-rubber(over, el.clientWidth)}px)` : ''
  }
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current, el = scroller.current
    drag.current = null
    if (!d || !el) return
    const off = el.style.transform
    if (off) {
      el.style.transform = ''
      if (!reduced()) el.animate([{ transform: off }, { transform: 'none' }], { duration: 500, easing: EASE_SMOOTH })
    }
    if (!d.moved) return
    const w = el.clientWidth, from = Math.round(d.left / w)
    const v = e.timeStamp - d.pt > 100 ? 0 : d.v // a held pointer has no fling
    const to = Math.round(project(el.scrollLeft, -v) / w)
    go(Math.max(from - 1, Math.min(from + 1, to)))
  }

  const s = support[0]
  return (
    <div className="relative min-h-svh overflow-x-clip bg-black font-body text-[#ecebe8] [--g:clamp(20px,5vw,72px)] [--i:clamp(28px,4vw,64px)] md:h-svh md:min-h-[640px]">
      <div ref={scroller} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        onScroll={e => setI(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}
        className="md:flex md:h-full md:snap-x md:snap-mandatory md:overflow-x-auto md:overflow-y-hidden md:[scrollbar-width:none]! md:[&::-webkit-scrollbar]:hidden">

        {/* 1 · Cover: the portrait on the left leaf, the mark and name on the right. */}
        <Spread name="Cover" className="border-t-0">
          <div ref={coverL} className="relative aspect-[4/5] overflow-hidden md:aspect-auto md:h-full">
            <img src={portrait} alt="Ricey" className="absolute inset-0 size-full object-cover object-[50%_28%]" />
            <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.55),transparent_22%)] md:bg-[linear-gradient(to_bottom,rgba(0,0,0,0.25),transparent_15%)]" />
          </div>
          <div ref={coverR} style={{ transformOrigin: 'left center' }} className="md:h-full md:bg-black">
            <Page head="Liner notes" folio={1} side="r">
              <div className="flex flex-col items-center py-6 md:py-0">
                <Mark className="w-[clamp(120px,14vw,200px)]" />
                <h1 className={`${DISPLAY} mr-[-0.42em] mt-10 tracking-[0.42em]`}>{NAME}</h1>
                <button type="button" onClick={() => go(1)} className={`${LABEL} mt-14 hidden min-h-11 items-center gap-3 rounded-full border border-white/25 px-6 text-white/80 transition-colors duration-200 [@media(hover:hover)]:hover:border-white/70 md:inline-flex ${focus}`}>
                  Open <Chevron />
                </button>
              </div>
            </Page>
          </div>
        </Spread>

        {/* 2 · Notes: the statement set large, the mark blind-embossed opposite. */}
        <Spread name="Notes">
          <div className="hidden md:block md:h-full">
            <Page head="Ricey" folio={2} side="l">
              <Mark outline className="mx-auto w-[72%]" />
            </Page>
          </div>
          <Page head="Notes" folio={3} side="r">
            <p className={`${DISPLAY} max-w-[15ch] text-balance`}>{STATEMENT}</p>
          </Page>
        </Spread>

        {/* 3 · Side A: Years, with the excerpt as the needle drop. */}
        <Spread name="Side A">
          <Page head="Side A" folio={4} side="l">
            <Record playing={player.playing} />
          </Page>
          <Page head={`${release.format}, ${release.label}, ${release.year}`} folio={5} side="r">
            <div className="max-w-[520px]">
              <h2 className={`${DISPLAY} mr-[-0.3em] uppercase tracking-[0.3em]`}>{release.title}</h2>
              <p className={`${BODY} mt-5 max-w-[52ch] text-white/65`}>{release.blurb}</p>
              <div className="mt-9"><Player p={player} /></div>
              <ul className="mt-6 flex flex-wrap gap-x-7">
                {release.links.filter(l => l.url).map(l => (
                  <li key={l.name}><a href={l.url} target="_blank" rel="noopener" className={`${BODY} ${link}`}>{l.name}</a></li>
                ))}
              </ul>
            </div>
          </Page>
        </Spread>

        {/* 4 · Credits: what else he wrote and produced, set like a liner-notes credit list. */}
        <Spread name="Credits">
          <Page head="Credits" folio={6} side="l">
            <h2 className={DISPLAY}>Written &amp; produced</h2>
            <p className={`${BODY} mt-5 max-w-[44ch] text-white/65`}>Records Ricey wrote and produced, newest first.</p>
          </Page>
          <Page head={`${productions.length} records`} folio={7} side="r">
            <ul className="border-t border-white/10">
              {productions.map(p => {
                const row = (
                  <>
                    {p.art ? <img src={p.art} alt="" className="size-12 rounded-[2px] object-cover" /> : <span className="size-12 rounded-[2px] bg-white/10" />}
                    <span className="min-w-0">
                      <span className={`${TITLE} block truncate`}>{p.title}</span>
                      <span className={`${BODY} block truncate text-white/55`}>{p.artist}</span>
                    </span>
                    <span className={`${LABEL} tabular-nums text-white/45`}>{month(p.date)}</span>
                  </>
                )
                const cls = 'grid min-h-[72px] grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-4 border-b border-white/10 py-3'
                return (
                  <li key={p.id}>
                    {p.url
                      ? <a href={p.url} target="_blank" rel="noopener" aria-label={`${p.title} by ${p.artist}`} className={`${cls} transition-opacity duration-200 [@media(hover:hover)]:hover:opacity-70 ${focus}`}>{row}</a>
                      : <div className={cls}>{row}</div>}
                  </li>
                )
              })}
            </ul>
          </Page>
        </Spread>

        {/* 5 · Thanks: support on the left, what's on rotation and where to follow on the right. */}
        <Spread name="Thanks">
          <Page head="Thanks" folio={8} side="l">
            {s && (
              <figure className="flex flex-col gap-6 sm:flex-row sm:items-end lg:gap-10">
                {s.youtubeId && (
                  <div className="h-[420px] w-[236px] shrink-0 overflow-hidden rounded-[2px] border border-white/10 bg-[#0b0b0b] [aspect-ratio:9/16] max-md:h-auto max-md:w-[min(100%,260px)]">
                    <iframe src={`https://www.youtube-nocookie.com/embed/${s.youtubeId}`} title={`${s.source} ${s.context}`} loading="lazy"
                      allow="encrypted-media; picture-in-picture" allowFullScreen className="size-full" style={{ border: 0 }} />
                  </div>
                )}
                <figcaption className="min-w-0 flex-1">
                  <p className={TITLE}>{s.source}</p>
                  <p className={`${BODY} text-white/55`}>{s.context}</p>
                  {s.url && <a href={s.url} target="_blank" rel="noopener" className={`${BODY} ${link} mt-4 whitespace-nowrap`}>Watch on YouTube</a>}
                </figcaption>
              </figure>
            )}
          </Page>
          <Page head={playlist.title} folio={9} side="r">
            <div className="shrink-0 overflow-hidden rounded-[12px] border border-white/10 bg-[#0b0b0b]">
              <iframe src={`https://open.spotify.com/embed/playlist/${playlist.embedId}?utm_source=generator&theme=0`} title={playlist.title}
                width="100%" height={352} loading="lazy" allow="clipboard-write; encrypted-media; fullscreen; picture-in-picture" className="block" style={{ border: 0 }} />
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-7">
              <span className={`${LABEL} mr-1 text-white/55`}>Follow</span>
              {socials.map(x => <a key={x.name} href={x.url} target="_blank" rel="noopener" className={`${BODY} ${link}`}>{x.name}</a>)}
            </div>
          </Page>
        </Spread>
      </div>

      {/* Contents and turning, desktop only. */}
      <div ref={bar} className="absolute inset-x-0 bottom-0 z-30 hidden h-[88px] items-center justify-between gap-6 border-t border-white/10 px-[var(--g)] md:flex">
        <div aria-hidden className="absolute left-0 top-[-1px] h-px w-1/5 bg-white/70 transition-transform duration-500 motion-reduce:transition-none" style={{ transform: `translateX(${i * 100}%)`, transitionTimingFunction: EASE }} />
        <nav aria-label="Contents" className="-ml-3 flex">
          {SPREADS.map((n, k) => (
            <button key={n} type="button" onClick={() => go(k)} aria-current={k === i ? 'true' : undefined} data-spread={k}
              className={`${LABEL} min-h-11 rounded-sm px-3 transition-colors duration-200 ${k === i ? 'text-white' : 'text-white/40 [@media(hover:hover)]:hover:text-white/75'} ${focus}`}>{n}</button>
          ))}
        </nav>
        <div className="flex items-center gap-5">
          <div className="flex gap-2">
            <button type="button" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous spread"
              className={`grid size-11 place-items-center rounded-full border border-white/20 transition-[border-color,opacity] duration-200 disabled:opacity-30 [@media(hover:hover)]:enabled:hover:border-white/70 ${focus}`}><Chevron left /></button>
            <button type="button" onClick={() => go(i + 1)} disabled={i === SPREADS.length - 1} aria-label="Next spread"
              className={`grid size-11 place-items-center rounded-full border border-white/20 transition-[border-color,opacity] duration-200 disabled:opacity-30 [@media(hover:hover)]:enabled:hover:border-white/70 ${focus}`}><Chevron /></button>
          </div>
        </div>
      </div>
    </div>
  )
}
