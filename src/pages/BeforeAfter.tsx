// C · Darkroom: the cover as a print on the enlarger. Left of the divider it is still in the
// fixer (grey, flat: Before), right of it developed (full colour: After). The divider is the
// switch: drag it past the middle and you hear that side. Releases sit below as a contact sheet.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ACTIVE_MODES, AB_TRACKS, fmt, inMode, shownPeaks, useAB, type ABTrack, type Mode } from '../lib/ab'
import { warm } from '../lib/abEngine'
import { EASE_SMOOTH, rubber } from '../lib/physics'
import { usePageTitle } from '../lib/usePageTitle'

const tracksIn = (m: Mode) => AB_TRACKS.filter(t => inMode(t, m))
const SNAP = { before: 0.88, after: 0.12 } // where A / B park the divider: a sliver of the other side stays in view
const BAND = [0.44, 0.56] // hysteresis: the audio flips only once the divider is clearly past the middle
const focus = 'outline-none focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#ecebe8]'
const micro = "font-wide text-[0.625rem] font-light uppercase tracking-[0.3em]"
const grain = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`
type V = 'before' | 'after'
const clamp = (p: number) => Math.min(1, Math.max(0, p))

// SoundCloud-style detail: the 160-bin peaks in the data are too coarse, so each clip is decoded
// once in the browser and read as N bins of true peak (max |sample|), normalised to the louder clip
// of the pair. Until that lands the stored peaks are drawn.
const BINS = 420
const fine = new Map<string, Promise<number[]>>()
function peaksOf(src: string) {
  let p = fine.get(src)
  if (!p) {
    p = fetch(src).then(r => r.arrayBuffer()).then(b => new OfflineAudioContext(1, 1, 44100).decodeAudioData(b)).then(buf => {
      const chans = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c))
      const step = Math.floor(buf.length / BINS)
      return Array.from({ length: BINS }, (_, i) => {
        let m = 0
        for (const ch of chans) for (let j = i * step, e = j + step; j < e; j++) { const x = Math.abs(ch[j]); if (x > m) m = x }
        return m
      })
    })
    p.catch(() => fine.delete(src)) // a failed decode retries next time
    fine.set(src, p)
  }
  return p
}
function useFine(t: ABTrack) {
  const [got, setGot] = useState<{ t: ABTrack; v: Record<V, number[]> } | null>(null)
  useEffect(() => {
    let live = true
    Promise.all([peaksOf(t.src.before), peaksOf(t.src.after)]).then(([b, a]) => {
      const top = Math.max(...b, ...a) || 1
      if (live) setGot({ t, v: { before: b.map(x => x / top), after: a.map(x => x / top) } })
    }).catch(() => {})
    return () => { live = false }
  }, [t])
  return got?.t === t ? got.v : null
}
// Same rule as the site's shownPeaks: with level match on, the louder clip's bars drop by the gain the player applies.
function trimmed(t: ABTrack, v: V, match: boolean, src: number[]) {
  const gap = t.lufs.after - t.lufs.before
  if (!match || v !== (gap > 0 ? 'after' : 'before')) return src
  const k = Math.pow(10, -Math.abs(gap) / 20)
  return src.map(p => p * k)
}

// One print of the cover: blurred cover as the paper, the sharp cover on it, that version's waveform along the bottom.
function Plate({ t, v, match, prog, fineV }: { t: ABTrack; v: V; match: boolean; prog: number; fineV: number[] | null }) {
  const peaks = fineV ? trimmed(t, v, match, fineV) : shownPeaks(t, v, match)
  const n = peaks.length, W = n * 3
  // Bars 2 wide with a 1 gap, rising from a baseline at 70%; a dimmer 30% reflection hangs below it.
  const up = peaks.map((p, i) => `M${i * 3} 70V${(70 - Math.max(1, p * 68)).toFixed(1)}h2V70z`).join('')
  const down = peaks.map((p, i) => `M${i * 3} 71v${Math.max(0.5, p * 28).toFixed(1)}h2V71z`).join('')
  const id = `c-played-${v}`
  return (
    <>
      <div className="absolute inset-0" style={v === 'before' ? { filter: 'grayscale(1) contrast(0.78) brightness(0.8)' } : undefined}>
        <img src={t.art} alt="" aria-hidden className="absolute inset-0 size-full scale-125 object-cover opacity-50 blur-2xl" />
        <img src={t.art} alt={v === 'after' ? `${t.title} cover` : ''} aria-hidden={v === 'before'} draggable={false}
          className="absolute left-1/2 top-[46%] aspect-square h-[58%] -translate-x-1/2 -translate-y-1/2 object-cover shadow-[0_24px_60px_rgba(0,0,0,0.55)] md:h-[70%]" />
      </div>
      <svg viewBox={`0 0 ${W} 100`} preserveAspectRatio="none" aria-hidden className="absolute inset-x-5 bottom-3 h-14 w-[calc(100%-40px)] md:inset-x-6 md:h-[72px] md:w-[calc(100%-48px)]">
        <defs><clipPath id={id}><rect width={W} height="100" transform={`scale(${prog} 1)`} /></clipPath></defs>
        <path d={up} fill="#ecebe8" opacity={0.32} />
        <path d={down} fill="#ecebe8" opacity={0.14} />
        <g clipPath={`url(#${id})`}>
          <path d={up} fill="#ffffff" />
          <path d={down} fill="#ffffff" opacity={0.45} />
        </g>
      </svg>
    </>
  )
}

const Play = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 16 16" className="size-4" aria-hidden fill="currentColor">
    {on ? <><rect x="3.5" y="2.5" width="3" height="11" /><rect x="9.5" y="2.5" width="3" height="11" /></> : <path d="M4.5 2.5v11l9-5.5z" />}
  </svg>
)

export default function BeforeAfter() {
  usePageTitle('Before / After')
  const [mode, setMode] = useState<Mode>((ACTIVE_MODES.find(m => m.mode === 'Mixing & mastering') ?? ACTIVE_MODES[0]).mode)
  const list = useMemo(() => tracksIn(mode), [mode])
  const ab = useAB(list)
  const [reduce] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)

  const frame = useRef<HTMLDivElement>(null)
  const outer = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const divider = useRef<HTMLDivElement>(null)
  const handle = useRef<HTMLDivElement>(null)
  const pRef = useRef(0.5)
  const verRef = useRef<V>(ab.version)
  const abRef = useRef(ab)

  // The split, moved by transform only: the After layer slides right, its picture counter-slides so it stays put.
  // p may sit past 0..1 while a drag is rubber-banding; callers clamp everywhere else.
  const apply = (p: number, ms = 0) => {
    pRef.current = p
    const tr = ms && !reduce ? `transform ${ms}ms ${EASE_SMOOTH}` : 'none'
    const set = (el: HTMLElement | null, k: number) => { if (el) { el.style.transition = tr; el.style.transform = `translateX(${k * p * 100}%)` } }
    set(outer.current, 1); set(inner.current, -1); set(divider.current, 1)
    handle.current?.setAttribute('aria-valuenow', String(Math.round((1 - clamp(p)) * 100)))
  }
  const drive = (p: number, ms = 0) => {
    apply(p, ms)
    const v: V | null = pRef.current < BAND[0] ? 'after' : pRef.current > BAND[1] ? 'before' : null
    if (v && v !== verRef.current) { verRef.current = v; abRef.current.setVersion(v) }
  }
  const go = (v: V) => { apply(SNAP[v], 560); verRef.current = v; abRef.current.setVersion(v) }
  const goRef = useRef(go)
  // Keep the handlers' view of the latest render (refs are written after render, not during it).
  useLayoutEffect(() => { verRef.current = ab.version; abRef.current = ab; goRef.current = go })

  // One arrival: the print develops, the divider sweeping in from the right edge to the middle.
  useLayoutEffect(() => {
    if (reduce) return apply(0.5)
    apply(1)
    const id = requestAnimationFrame(() => requestAnimationFrame(() => apply(0.5, 1600)))
    return () => cancelAnimationFrame(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Space plays; B / A and Left / Right switch (sliders keep their own arrows, buttons their own Space).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target as HTMLElement
      if (el.closest('textarea,select,[contenteditable]') || (el instanceof HTMLInputElement && el.type !== 'range')) return
      const own = el.closest('input,[role=slider]')
      if (e.code === 'Space') { if (own || el.closest('button,a,[role=switch]')) return; e.preventDefault(); abRef.current.play() }
      else if (e.key === 'b' || e.key === 'B' || (e.key === 'ArrowLeft' && !own)) { e.preventDefault(); goRef.current('before') }
      else if (e.key === 'a' || e.key === 'A' || (e.key === 'ArrowRight' && !own)) { e.preventDefault(); goRef.current('after') }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])

  const ratio = (x: number) => { const r = frame.current!.getBoundingClientRect(); return (x - r.left) / r.width }
  // Past either edge the divider follows with iOS rubber-band resistance, then springs back on release.
  const band = (x: number) => {
    const w = frame.current!.getBoundingClientRect().width, px = ratio(x) * w
    return (px < 0 ? rubber(px, w) : px > w ? w + rubber(px - w, w) : px) / w
  }
  const dragging = useRef(false)
  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('[data-seek]')) return
    dragging.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    drive(ratio(e.clientX), 160)
  }
  const onMove = (e: React.PointerEvent) => {
    if (dragging.current) drive(band(e.clientX))
  }
  const onUp = () => {
    dragging.current = false
    if (pRef.current !== clamp(pRef.current)) apply(clamp(pRef.current), 500)
  }

  const seekAt = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    ab.seek((e.clientX - r.left) / r.width)
  }

  const prog = ab.dur ? ab.time / ab.dur : 0
  const fineP = useFine(ab.track)
  const t = ab.track
  const heard = (v: V) => (ab.version === v ? 'opacity-100' : 'opacity-40')

  return (
    <div dir="ltr" className="relative min-h-svh bg-black font-body text-[0.8125rem] text-[#ecebe8] [--g:clamp(20px,5vw,72px)]">
      <div className="px-[var(--g)] pb-14 pt-[72px]">
        {/* Header: what you are hearing, and which comparison. */}
        <header className="grid gap-x-10 gap-y-4 pt-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:pt-7">
          <div className="min-w-0">
            <h1 className="text-balance font-wide text-[clamp(1.375rem,2.4vw,2.25rem)] font-extralight uppercase leading-[1.1] tracking-[0.12em]">{t.title}</h1>
            <p className="mt-2 text-white/55">{t.artist}</p>
          </div>
          <div className="md:text-right">
            {ACTIVE_MODES.length > 1 && (
              <div role="group" aria-label="Comparison" className="-mx-3 flex flex-wrap md:justify-end">
                {ACTIVE_MODES.map(m => (
                  <button key={m.mode} type="button" aria-pressed={m.mode === mode} onClick={() => { setMode(m.mode); ab.select(0) }}
                    className={`relative h-11 rounded-sm px-3 ${micro} transition-opacity duration-200 ${m.mode === mode ? 'opacity-100' : 'opacity-45 hover:opacity-80'} ${focus}`}>
                    {m.mode}
                    <span aria-hidden className={`absolute inset-x-3 bottom-2 h-px bg-current transition-opacity duration-200 ${m.mode === mode ? 'opacity-100' : 'opacity-0'}`} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </header>

        {/* The print. Drag anywhere on it to move the divider. */}
        <div ref={frame} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
          className="relative mt-6 aspect-[4/5] cursor-ew-resize touch-pan-y select-none overflow-hidden bg-[#0a0a0a] md:aspect-auto md:h-[clamp(320px,calc(100dvh-480px),560px)]">
          <div className="absolute inset-0"><Plate t={t} v="before" match={ab.match} prog={prog} fineV={fineP?.before ?? null} /></div>
          <div ref={outer} className="absolute inset-0 overflow-hidden will-change-transform">
            <div ref={inner} className="absolute inset-0 will-change-transform"><Plate t={t} v="after" match={ab.match} prog={prog} fineV={fineP?.after ?? null} /></div>
          </div>
          <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.06]" style={{ backgroundImage: grain }} />

          <div className="pointer-events-none absolute inset-x-5 top-5 flex justify-between md:inset-x-6 md:top-6">
            <p className={`${micro} transition-opacity duration-300 ${heard('before')}`}>Before</p>
            <p className={`${micro} text-right transition-opacity duration-300 ${heard('after')}`}>After</p>
          </div>

          <div ref={divider} aria-hidden={false} className="pointer-events-none absolute inset-0 will-change-transform">
            <span className="absolute inset-y-0 left-0 w-px -translate-x-1/2 bg-white/85" />
            <div ref={handle} role="slider" tabIndex={0} aria-label="Divider: left is Before, right is After" aria-valuemin={0} aria-valuemax={100} aria-valuenow={50}
              aria-valuetext={ab.version === 'after' ? 'Hearing After' : 'Hearing Before'}
              onKeyDown={e => {
                const step = e.key === 'ArrowLeft' ? -0.05 : e.key === 'ArrowRight' ? 0.05 : 0
                if (step) { e.preventDefault(); drive(clamp(pRef.current + step), 200) }
              }}
              className={`pointer-events-auto absolute left-0 top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/70 bg-black/60 ${focus}`}>
              <svg viewBox="0 0 20 10" className="w-5" aria-hidden fill="none" stroke="#ecebe8" strokeWidth="1"><path d="M5 1 1 5l4 4M15 1l4 4-4 4" /></svg>
            </div>
          </div>

          <div data-seek role="slider" tabIndex={0} aria-label="Seek" aria-valuemin={0} aria-valuemax={Math.round(ab.dur)} aria-valuenow={Math.round(ab.time)} aria-valuetext={`${fmt(ab.time)} of ${fmt(ab.dur)}`}
            onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); seekAt(e) }}
            onPointerUp={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) seekAt(e) }}
            onKeyDown={e => {
              const s = e.key === 'ArrowLeft' ? -5 : e.key === 'ArrowRight' ? 5 : 0
              if (s && ab.dur) { e.preventDefault(); ab.seek((ab.time + s) / ab.dur) }
            }}
            className={`absolute inset-x-5 bottom-2 h-14 cursor-pointer md:inset-x-6 md:bottom-3 ${focus}`} />
        </div>

        {/* Transport. */}
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          <button type="button" onClick={ab.play} disabled={ab.loading || ab.failed} aria-label={ab.playing ? 'Pause' : 'Play'}
            className={`grid size-12 place-items-center rounded-full border border-white/25 transition-[border-color,opacity] duration-200 hover:border-white/70 disabled:opacity-40 ${focus}`}>
            <Play on={ab.playing} />
          </button>
          <p className="min-w-[4.75rem] tabular-nums text-white/60"><span className="text-[#ecebe8]">{fmt(ab.time)}</span> / {ab.loading ? '–:––' : fmt(ab.dur)}</p>
          <div role="radiogroup" aria-label="Version" className="ml-auto flex md:ml-0">
            {(['before', 'after'] as const).map(v => (
              <button key={v} type="button" role="radio" aria-checked={ab.version === v} onClick={() => go(v)}
                className={`relative h-11 rounded-sm px-2 md:px-3 ${micro} transition-opacity duration-200 ${ab.version === v ? 'opacity-100' : 'opacity-45 hover:opacity-80'} ${focus}`}>
                {v}<span className="ml-2 hidden text-white/40 md:inline">{v === 'before' ? 'B' : 'A'}</span>
                <span aria-hidden className={`absolute inset-x-2 bottom-2 md:inset-x-3 h-px bg-current transition-opacity duration-200 ${ab.version === v ? 'opacity-100' : 'opacity-0'}`} />
              </button>
            ))}
          </div>

          <div className="flex w-full flex-wrap items-center gap-x-5 gap-y-1 md:ml-auto md:w-[24rem]">
            <button type="button" role="switch" aria-checked={ab.match} onClick={() => ab.setMatch(!ab.match)}
              className={`-ml-1 flex h-11 items-center gap-3 rounded-sm px-1 ${focus}`}>
              <span aria-hidden className={`relative h-[18px] w-8 rounded-full border transition-colors duration-200 ${ab.match ? 'border-white/80' : 'border-white/30'}`}>
                <span className={`absolute left-[3px] top-[3px] size-2.5 rounded-full bg-[#ecebe8] transition-[transform,opacity] duration-200 ${ab.match ? 'translate-x-[14px] opacity-100' : 'opacity-50'}`} />
              </span>
              Level match
            </button>
            <label className="order-2 ml-auto flex h-11 items-center gap-3">
              
              <input type="range" min={0} max={1} step={0.01} value={ab.vol} onChange={e => ab.setVol(+e.target.value)} aria-label="Volume"
                className={`h-11 w-24 cursor-pointer appearance-none bg-transparent md:w-28 [&::-moz-range-thumb]:size-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-[#ecebe8] [&::-moz-range-track]:h-px [&::-moz-range-track]:bg-white/30 [&::-webkit-slider-runnable-track]:h-px [&::-webkit-slider-runnable-track]:bg-white/30 [&::-webkit-slider-thumb]:-mt-[5.5px] [&::-webkit-slider-thumb]:size-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#ecebe8] ${focus}`} />
            </label>
          </div>
        </div>
        {ab.failed && <p role="alert" className="mt-2 text-white/55">This clip didn&rsquo;t load. Check your connection and pick it again.</p>}
        <p className="sr-only" aria-live="polite">Hearing {ab.version === 'after' ? 'After' : 'Before'}</p>

        {/* Contact sheet. */}
        <section aria-label="Releases" className="mt-8 border-t border-white/10 pt-1">
          <div className="-mx-[var(--g)] mt-4 overflow-x-auto px-[var(--g)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <ul className="relative flex w-max snap-x gap-3 py-3 md:gap-4">
              {list.map((r, i) => {
                const on = i === ab.idx
                return (
                  <li key={r.id} className="snap-start">
                    <button type="button" aria-pressed={on} onClick={() => ab.select(i)} onPointerEnter={() => warm(r)} onPointerDown={() => warm(r)}
                      className={`group block w-20 rounded-sm pt-2 text-left md:w-24 ${focus}`}>
                      <span className={`mt-2 block aspect-square outline outline-1 outline-offset-[3px] transition-[outline-color] duration-200 ${on ? 'outline-[#ecebe8]' : 'outline-transparent'}`}>
                        <img src={r.art} alt="" className={`size-full object-cover transition-opacity duration-200 ${on ? 'opacity-100' : 'opacity-50 group-hover:opacity-85'}`} />
                      </span>
                      <span className="mt-3 block truncate">{r.title}</span>
                      <span className="block truncate pb-2 text-white/45">{r.artist}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>
      </div>
    </div>
  )
}
