// Corridor credits: a 2.39:1 frame (4:5 on phones) with depth inside it. The records wait one
// behind another in the dark; each travels up to the camera, holds while its credit reads beside
// it, then passes the lens as the next arrives. Opens on the title card, ends on the Moonrise. It
// plays itself; wheel, swipe, drag, arrows and Space take over at once.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { HILLS, MARK, MOON } from '../components/Moonrise'
import { sortRoles, useCredits, type Credit } from '../lib/credits'
import { DEFAULT_MS, EASE_SMOOTH, project, rubber } from '../lib/physics'
import { creditPlays, shortPlays, totalPlays, useStreams } from '../lib/streams'
import { usePageTitle } from '../lib/usePageTitle'

const DWELL = 2400 // ms a record holds at the front
const TRAVEL = 700 // ms the spring takes to bring the next one up
const HOLD = 3600 // ms autoplay waits after the viewer takes over
const PX = 220 // px of drag per record
const CUT = [33.316, 35.053] // the dark gap under each lit ridge, as MARK.moon cuts it
const grain = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`
const focus = 'outline-none focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#ecebe8]'

// The four sizes: display, title, body, label.
const DISPLAY = 'font-wide font-extralight leading-none tabular-nums text-[clamp(1.75rem,2.8cqw,2.5rem)]'
const TITLE = 'font-wide font-extralight uppercase tracking-[0.16em] text-[clamp(1.125rem,1.7cqw,1.5rem)] leading-[1.25]'
const BODY = 'text-[0.9375rem] leading-6'
const LABEL = 'text-[0.6875rem] uppercase leading-6 tracking-[0.24em] text-white/50'

// Layout in one place. Phones: the cover centred high, the credit under it, the queue rising above.
// Wide: cover and credit mirrored about the frame's centre line, the queue receding up and left.
const css = `
.ccG { --g: clamp(20px, 5cqw, 72px); --fw: min(100cqw, calc((100cqh - 176px) * 0.8)); --fh: calc(var(--fw) * 1.25);
  --cover: min(calc(var(--fw) - 2 * var(--g)), calc(var(--fh) * 0.44)); --cx: calc((var(--fw) - var(--cover)) / 2); --cy: calc(var(--fh) * 0.1);
  --tx: var(--g); --tw: calc(var(--fw) - 2 * var(--g)); --ty: calc(var(--cy) + var(--cover) + 20px); }
@media (min-width: 768px) {
  .ccG { --fw: min(100cqw, calc((100cqh - 152px) * 2.39)); --fh: calc(var(--fw) / 2.39);
    --cover: calc(var(--fh) * 0.62); --cx: calc(var(--fw) / 2 - 48px - var(--cover)); --cy: calc((var(--fh) - var(--cover)) / 2);
    --tx: calc(var(--fw) / 2 + 48px); --tw: max(var(--cover), 280px); --ty: 50%; }
}`

const fmt = (n: number) => n.toLocaleString('en-GB')
const yearOf = (date: string) => date.slice(0, 4)
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

const VERB: Record<string, string> = { Mixing: 'mixed', Mastering: 'mastered', Producer: 'produced', Composer: 'composed', Lyricist: 'written' }
function byLine(roles: string[]) {
  const v = sortRoles(roles).map(r => VERB[r] ?? r.toLowerCase())
  const s = v.length > 1 ? `${v.slice(0, -1).join(', ')} and ${v[v.length - 1]}` : v[0] ?? 'credited'
  return `${s[0].toUpperCase()}${s.slice(1)} by`
}

const Arrow = ({ className = '' }) => (
  <svg viewBox="0 0 10 10" className={`size-2.5 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.1" aria-hidden>
    <path d="M2 8 8 2M3.5 2H8v4.5" />
  </svg>
)

// The credit, End-credits style: centred lines under one another.
function Lines({ c, plays }: { c: Credit; plays: number }) {
  const t = <span className="mr-[-0.16em]">{c.title}</span>
  return (
    <div className="text-center">
      <h2 className={TITLE}>
        {c.url
          ? <a href={c.url} target="_blank" rel="noopener noreferrer" draggable={false} className={`group relative inline-flex min-h-11 items-center text-balance rounded-sm ${focus}`}>
              {t}<Arrow className="absolute left-full ml-3 text-white/50 transition-colors duration-200 group-hover:text-white" />
              <span className="sr-only"> (opens the release)</span>
            </a>
          : <span className="inline-flex min-h-11 items-center text-balance">{t}</span>}
      </h2>
      <p className={`${BODY} text-white/70`}>{c.artist}</p>
      <p className={`${LABEL} mt-4 text-balance md:mt-6`}>{byLine(c.roles)}</p>
      <p className={`${BODY} mr-[-0.32em] font-wide font-light tracking-[0.32em]`}>RICEY</p>
      <p className={`${BODY} mt-4 tabular-nums md:mt-6`}>{plays ? shortPlays(plays) : '<1K'} <span className="text-white/50">streams · {yearOf(c.date)}</span></p>
    </div>
  )
}

// The Moonrise mark, drawn from its parts so the moon can rise behind the hills on the last card.
function Moonrise({ moon }: { moon: React.RefObject<SVGCircleElement | null> }) {
  return (
    <svg viewBox="5 22 90 50" className="w-[clamp(88px,8cqw,128px)] overflow-visible" aria-hidden>
      <defs>
        <mask id="ccg-behind-hills" maskUnits="userSpaceOnUse" x="-50" y="-50" width="200" height="200">
          <rect x="-50" y="-50" width="200" height="200" fill="#fff" />
          {HILLS.map((h, i) => <circle key={h.cx} cx={h.cx} cy={h.cy} r={CUT[i]} fill="#000" />)}
        </mask>
      </defs>
      <g mask="url(#ccg-behind-hills)"><circle ref={moon} cx={MOON.cx} cy={MOON.cy} r={MOON.r} fill="#fff" /></g>
      <g fill="#fff"><path d={MARK.back} /><path d={MARK.front} /></g>
    </svg>
  )
}

export default function Credits() {
  usePageTitle('Credits')
  const credits = useCredits()
  const { tracks } = useStreams()
  const N = credits.length
  const LAST = N + 1 // positions: 0 title card, 1..N records, N + 1 closing card
  const total = totalPlays(credits, tracks)

  const [still] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [playing, setPlaying] = useState(!still)
  const [idx, setIdx] = useState(0)
  const frame = useRef<HTMLDivElement>(null)
  const corridor = useRef<HTMLDivElement>(null)
  const items = useRef<(HTMLDivElement | null)[]>([])
  const lines = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLDivElement>(null)
  const closer = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const moon = useRef<SVGCircleElement>(null)
  // The travel lives outside React: position, velocity, target, when autoplay next steps. The
  // list rides along so the one long-lived loop sees the API's list once it lands.
  const S = useRef({ x: 0, v: 0, target: 0, next: 0, playing: !still, idx: 0, drawn: NaN, geo: { dx: 0, dy: 0, dz: 160 }, list: credits,
    drag: null as null | { id: number; x0: number; y0: number; p0: number; moved: boolean; hist: { t: number; d: number }[] }, suppress: false })

  useEffect(() => { S.current.playing = playing }, [playing])

  const paint = () => {
    const s = S.current, { x, geo } = s, n = s.list.length, last = n + 1
    s.drawn = x
    const k = Math.round(x)
    items.current.forEach((el, j) => {
      if (!el) return
      const i = j + 1
      if (still) { el.style.opacity = i === k ? '1' : '0'; el.style.visibility = 'visible'; el.style.pointerEvents = i === k ? 'auto' : 'none'; return }
      const d = i - x
      if (d < -0.5 || d > 5.6) { el.style.visibility = 'hidden'; return }
      el.style.visibility = 'visible'
      // Ahead: back along the queue. Passed: straight at the lens, growing as it goes.
      el.style.transform = d >= 0 ? `translate3d(${geo.dx * d}px,${geo.dy * d}px,${-geo.dz * d}px)` : `translate3d(0,0,${-geo.dz * d * 2.4}px)`
      el.style.opacity = String(d >= 0 ? Math.min(1, 5.6 - d) : Math.max(0, 1 + d * 2.2))
      el.style.zIndex = String(100 - Math.round(d * 10))
      el.style.pointerEvents = d < -0.2 ? 'none' : 'auto'
      ;(el.firstElementChild as HTMLElement).style.opacity = String(1 - Math.min(d < 0 ? 0 : d, 5) * 0.15) // dimmer further back
    })
    // The queue and its credit surface after the title card and give way to the closing card.
    const mid = clamp(x, 0, 1) * clamp(last - x, 0, 1)
    corridor.current!.style.opacity = String(mid)
    const off = k - x // -0.5..0.5: the credit fades out rising and the next fades in from below
    lines.current!.style.opacity = String(mid * Math.max(0, 1 - Math.abs(off) * 2.2))
    lines.current!.style.transform = still ? '' : `translateY(${off * 28}px)`
    const o = clamp(1 - x, 0, 1), c = clamp(x - n, 0, 1)
    opener.current!.style.opacity = String(o); opener.current!.style.visibility = o > 0.01 ? 'visible' : 'hidden'
    opener.current!.style.transform = still ? '' : `scale(${1 + (1 - o) * 0.06})`
    closer.current!.style.opacity = String(c); closer.current!.style.visibility = c > 0.01 ? 'visible' : 'hidden'
    closer.current!.style.transform = still ? '' : `scale(${0.96 + c * 0.04})`
    bar.current!.style.transform = `scaleX(${x / last})`
    if (k !== s.idx) { s.idx = k; setIdx(k) }
  }

  const go = (n: number, user = true) => {
    const s = S.current
    s.target = clamp(n, 0, s.list.length + 1)
    s.next = performance.now() + (user ? HOLD : 0) + DWELL + TRAVEL
    if (still) s.x = s.target
  }
  const step = (dir: number) => { const s = S.current, k = Math.round(s.x); go(clamp(s.target + dir, k - 2, k + 2)) } // no queue past two
  const toggle = () => {
    const s = S.current
    if (!playing && s.target >= s.list.length + 1) go(0, false) // at the end: rewind and roll again
    else s.next = performance.now() + (s.target === 0 ? 900 : 300)
    setPlaying(p => !p)
  }
  // The long-lived listeners call the latest handlers.
  const fns = useRef({ go, step, toggle })
  const paintRef = useRef(paint)
  useLayoutEffect(() => { fns.current = { go, step, toggle }; paintRef.current = paint })

  // A new list from the API: keep the position in range and redraw.
  useLayoutEffect(() => {
    const s = S.current
    s.list = credits
    s.target = clamp(s.target, 0, credits.length + 1)
    s.drawn = NaN
  }, [credits])

  // Geometry follows the cover: up and left on wide screens, straight up on phones.
  useLayoutEffect(() => {
    const el = corridor.current!.firstElementChild as HTMLElement
    const ro = new ResizeObserver(() => {
      const c = el.offsetWidth, wide = matchMedia('(min-width: 768px)').matches
      S.current.geo = wide ? { dx: -0.16 * c, dy: -0.08 * c, dz: 170 } : { dx: 0, dy: -0.12 * c, dz: 150 }
      S.current.drawn = NaN
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // One loop: the spring, autoplay's clock, and transforms written only when the position moved.
  useEffect(() => {
    const s = S.current
    let raf = 0, last = performance.now()
    s.next = last + 2600 // the title card holds before the first record comes up
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000); last = now
      if (s.playing && !s.drag && now >= s.next) {
        if (s.target >= s.list.length + 1) { s.playing = false; setPlaying(false) }
        else { s.target += 1; s.next = now + DWELL + TRAVEL }
      }
      if (still) s.x = s.target
      else if (!s.drag) { // critically damped: arrives without wobble, keeps its speed when retargeted
        s.v += (150 * (s.target - s.x) - 24.5 * s.v) * dt; s.x += s.v * dt
        if (Math.abs(s.target - s.x) < 0.0005 && Math.abs(s.v) < 0.001) { s.x = s.target; s.v = 0 }
      }
      if (s.x !== s.drawn) paintRef.current()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    // Wheel and keys live on the frame, so the page still scrolls around it. At either end the
    // gesture passes through to the page.
    const el = frame.current!
    const atEnd = (dir: number) => (dir > 0 && s.target >= s.list.length + 1) || (dir < 0 && s.target <= 0)
    // Wheel: one record per gesture, so a trackpad's momentum tail never queues more.
    let acc = 0, lastW = 0, stepped = 0, armed = true
    const onWheel = (e: WheelEvent) => {
      const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX
      const now = performance.now()
      if (now - lastW > 160 || now - stepped > 700) armed = true
      if (window.scrollY > 0 || (armed && atEnd(Math.sign(d)))) { acc = 0; return }
      e.preventDefault()
      lastW = now
      if (!armed) return
      acc += d
      if (Math.abs(acc) > 30) { fns.current.step(Math.sign(acc)); acc = 0; armed = false; stepped = now }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const ctl = (e.target as HTMLElement).closest?.('a,button,input,textarea')
      const dir: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }
      if (e.key in dir) { if (atEnd(dir[e.key])) return; fns.current.step(dir[e.key]) }
      else if (e.key === 'Home') fns.current.go(0)
      else if (e.key === 'End') fns.current.go(s.list.length + 1)
      else if (e.key === ' ' && !ctl) fns.current.toggle()
      else if (e.key === 'Enter' && !ctl) {
        const k = Math.round(s.target)
        if (k === 0) fns.current.go(1)
        else if (k <= s.list.length && s.list[k - 1].url) window.open(s.list[k - 1].url, '_blank', 'noopener')
      } else return
      e.preventDefault()
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('keydown', onKey)
    return () => { cancelAnimationFrame(raf); el.removeEventListener('wheel', onWheel); el.removeEventListener('keydown', onKey) }
  }, [still])
  // Arrival: the title card rises in once.
  useLayoutEffect(() => {
    if (!still) opener.current?.firstElementChild?.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 1200, delay: 200, easing: EASE_SMOOTH, fill: 'backwards' })
  }, [still])

  // The closing card: the moon rises behind the hills as it arrives.
  useEffect(() => {
    if (!still && idx === LAST) moon.current?.animate([{ transform: 'translate(-14px, 26px)' }, { transform: 'none' }], { duration: 2400, easing: EASE_SMOOTH })
  }, [idx, still, LAST])

  // Swipe or drag: the queue follows the finger, then springs to where the fling would land.
  // A touch stops the travel where it is; the drag starts from there.
  const onDown = (e: React.PointerEvent) => {
    if ((e.pointerType === 'mouse' && e.button !== 0) || (e.target as HTMLElement).closest('button')) return
    const s = S.current
    s.v = 0
    s.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, p0: s.x, moved: false, hist: [] }
  }
  const onMove = (e: React.PointerEvent) => {
    const s = S.current, g = s.drag
    if (!g || g.id !== e.pointerId) return
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0
    const d = Math.abs(dx) > Math.abs(dy) ? dx : dy // left or up travels forward
    if (!g.moved && Math.abs(d) < 6) return
    if (!g.moved) { g.moved = true; e.currentTarget.setPointerCapture(e.pointerId) }
    const now = performance.now()
    g.hist.push({ t: now, d }); g.hist = g.hist.filter(h => now - h.t < 90)
    if (still) return
    const size = frame.current!.offsetWidth, end = s.list.length + 1
    let p = g.p0 - d / PX
    if (p < 0) p = rubber(p * PX, size) / PX // resistance past the ends
    else if (p > end) p = end + rubber((p - end) * PX, size) / PX
    s.x = p; s.v = 0
  }
  const onUp = (e: React.PointerEvent) => {
    const s = S.current, g = s.drag
    if (!g || g.id !== e.pointerId) return
    s.drag = null
    if (!g.moved) return
    s.suppress = true; setTimeout(() => { s.suppress = false }, 60)
    const h = g.hist, v = h.length > 1 ? (h[h.length - 1].d - h[0].d) / Math.max(1, h[h.length - 1].t - h[0].t) : 0 // px/ms
    if (still) { const d = h.length ? h[h.length - 1].d : 0; if (Math.abs(d) > 40) step(-Math.sign(d)); return }
    s.v = (-v * 1000) / PX
    const k = Math.round(g.p0)
    go(clamp(Math.round(s.x + project(0, -v) / PX), k - 2, k + 2)) // where the fling lands, no queue past two
  }

  const rel = clamp(idx, 1, N) - 1
  const nr = String(clamp(idx, 0, N)).padStart(2, '0')
  const front = credits[rel]

  return (
    <section className="ccG relative h-svh min-h-[560px] overflow-hidden bg-black font-body text-[#ecebe8] [container-type:size]">
      <style>{css}</style>

      {/* The frame: centred between equal bars, like Home. */}
      <div ref={frame} role="region" aria-roledescription="carousel" tabIndex={0}
        aria-label="Credits. Arrow keys move between releases, space plays or pauses, enter opens the release."
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        onClickCapture={e => { if (S.current.suppress) { e.preventDefault(); e.stopPropagation() } }}
        className="absolute left-1/2 top-1/2 h-[var(--fh)] w-[var(--fw)] -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none select-none overflow-hidden outline-none focus-visible:outline-1 focus-visible:-outline-offset-2 focus-visible:outline-white/40 active:cursor-grabbing">

        {/* The queue: a box the size of the front cover; the rest stand behind it in depth. */}
        <div ref={corridor} style={{ opacity: 0 }}>
          <div className="absolute left-[var(--cx)] top-[var(--cy)] size-[var(--cover)] [perspective:1200px]">
            {credits.map((c, j) => (
              <div key={c.id} data-i={j + 1} ref={el => { items.current[j] = el }} aria-hidden={j !== rel || idx < 1 || idx > N}
                onClick={() => { if (j + 1 !== S.current.target) go(j + 1) }}
                className={`absolute inset-0 bg-black will-change-transform [backface-visibility:hidden] ${still ? 'transition-opacity duration-300' : ''} ${j === rel ? '' : 'cursor-pointer'}`}
                style={{ visibility: 'hidden', opacity: 0 }}>
                <div className="size-full">
                  {c.art
                    ? j === rel && c.url
                      ? <a href={c.url} target="_blank" rel="noopener noreferrer" tabIndex={-1} draggable={false} className="block size-full"><img src={c.art} alt="" draggable={false} decoding="async" className="size-full object-cover" /></a>
                      : <img src={c.art} alt="" draggable={false} decoding="async" className="size-full object-cover" />
                    : <div className="size-full bg-[#111] ring-1 ring-inset ring-white/10" />}
                </div>
              </div>
            ))}
          </div>

          {/* The front record's credit: mirrored beside the cover on wide screens, under it on phones. */}
          <div className="absolute left-[var(--tx)] top-[var(--ty)] w-[var(--tw)] md:-translate-y-1/2">
            <div ref={lines} className="will-change-transform">{idx >= 1 && idx <= N && front && <Lines c={front} plays={creditPlays(front, tracks)} />}</div>
          </div>
        </div>

        {/* The title card. */}
        <h1 className="sr-only">Credits</h1>
        <div ref={opener} className="absolute inset-0 grid place-items-center text-center">
          <header>
            <p className={LABEL}>Ricey</p>
            <p aria-hidden className={`${DISPLAY} mr-[-0.42em] mt-4 uppercase tracking-[0.42em]`}>Credits</p>
            <p className={`${BODY} mt-5 text-white/70`}>{N} releases · <span className="tabular-nums">{fmt(total)}</span> total streams</p>
          </header>
        </div>

        {/* The closing card. */}
        <div ref={closer} className="absolute inset-0 flex flex-col items-center justify-center text-center" style={{ visibility: 'hidden', opacity: 0 }}>
          <Moonrise moon={moon} />
          <p className={`${DISPLAY} mt-9`}>{fmt(total)}</p>
          <p className={`${LABEL} mt-3`}>Total streams</p>
        </div>

        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.05]" style={{ backgroundImage: grain }} />
      </div>

      {/* The bottom bar: play or pause, how far the credits have run, and where. */}
      <div className="absolute inset-x-0 bottom-0 grid h-[calc((100cqh_-_var(--fh))/2)] grid-cols-[1fr_auto_1fr] items-center gap-5 px-[var(--g)]">
        <button type="button" onClick={toggle} aria-label={playing ? 'Pause the credits' : 'Play the credits'} style={{ transitionDuration: `${DEFAULT_MS}ms` }}
          className={`grid size-11 place-items-center justify-self-end rounded-full border border-white/30 transition-[border-color,transform] hover:border-white/70 active:scale-[0.96] ${focus}`}>
          <svg viewBox="0 0 12 12" className="size-3" fill="currentColor" aria-hidden>
            {playing ? <><rect x="2.5" y="2" width="2" height="8" /><rect x="7.5" y="2" width="2" height="8" /></> : <path d="M3.5 1.8v8.4L10 6z" />}
          </svg>
        </button>
        <div aria-hidden onClick={e => { const r = e.currentTarget.getBoundingClientRect(); go(Math.round(clamp((e.clientX - r.left) / r.width, 0, 1) * LAST)) }}
          className="relative flex h-11 w-[clamp(120px,16cqw,220px)] cursor-pointer items-center">
          <div className="relative h-px w-full bg-white/15">
            <div ref={bar} className="absolute inset-0 origin-left bg-[#ecebe8]" style={{ transform: 'scaleX(0)' }} />
          </div>
        </div>
        <p className={`${LABEL} tabular-nums`} aria-live="off">{nr} / {N}</p>
      </div>
    </section>
  )
}
