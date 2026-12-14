// Services: the quote slip, the one light surface on the black page. A printed quote that writes
// itself as the service and counts change, rising over a quiet frieze of released covers.
import { useState } from 'react'
import { Link } from 'react-router'
import { RATES } from '../content'
import { SEED } from '../lib/credits'
import { EASE_SMOOTH } from '../lib/physics'
import { gbp, perTrack, quote, type Id } from '../lib/quote'
import { usePageTitle } from '../lib/usePageTitle'

const SERVICES: { id: Id; name: string; desc: string; price: string; unit: string }[] = [
  { id: 'master', name: RATES[0].name, desc: RATES[0].desc, price: RATES[0].price, unit: RATES[0].unit },
  { id: 'stems', name: RATES[1].name, desc: RATES[1].desc, price: RATES[1].price, unit: RATES[1].unit },
  { id: 'mixmaster', name: 'Mixing & mastering', desc: 'From your stems to the release master. Balanced, finished and ready to go out.', price: '£300', unit: '/ track' },
]
const STEPS = [
  ['Send', 'Your files, prepared as below, with a reference track if you have one.'],
  ['Listen', 'You get the master back to hear on everything you own.'],
  ['Adjust', 'Notes go back and forth until it sounds right.'],
  ['Release', 'The final files, ready for distribution.'],
] as const
const PREP = [
  { title: 'For mastering', text: 'Your mix as a 32-bit float WAV, with no limiting on the master bus.' },
  { title: 'For mixing & mastering', text: 'All stems as 32-bit float WAVs, with no limiting on the master bus.' },
]
const work = SEED.filter(c => c.art && (c.roles.includes('Mixing') || c.roles.includes('Mastering')))
const CLOSING = 'Send a finished mix to be mastered, or your stems to be mixed and mastered.'

const G = 'px-[clamp(20px,5vw,72px)]'
const focus = 'outline-none focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#ecebe8]'
// Four sizes only: display, title, body, caps label.
const XL = "font-wide font-extralight text-[clamp(1.75rem,3.2vw,2.75rem)] leading-[1.1]"
const M = 'text-[1.125rem] leading-snug'
const S = 'text-[0.9375rem] leading-relaxed'
const CAPS = "font-wide font-light text-[0.6875rem] uppercase tracking-[0.28em]"
const NUM = 'tabular-nums lining-nums'
// Press feedback runs duration-250, DEFAULT_MS in lib/physics.
const pill = `inline-flex h-12 items-center justify-center rounded-full px-7 text-[0.9375rem] tracking-[0.02em] transition-[transform,background-color,border-color] duration-250 active:scale-[0.97] ${focus}`

const css = `
@media (prefers-reduced-motion: no-preference) {
  .f-rise { animation: f-rise 1100ms ${EASE_SMOOTH} 150ms backwards }
  .f-ink { animation: f-ink 500ms ${EASE_SMOOTH} backwards }
}
@keyframes f-rise { from { opacity: 0; transform: translateY(48px) } }
@keyframes f-ink { from { opacity: 0; transform: translateY(4px) } }
.f-edge { mask: radial-gradient(circle 5px at 50% 100%, transparent 98%, #000) 0 0 / 14px 100% repeat-x }
`

// Typable, min 1, no maximum. The draft lets the field be empty mid-edit without snapping to 1.
function Count({ label, value, set }: { label: string; value: number; set: (n: number) => void }) {
  const [draft, setDraft] = useState(String(value))
  const [shown, setShown] = useState(value)
  if (shown !== value) { setShown(value); setDraft(String(value)) } // the buttons changed it: show the new count
  const btn = `grid size-11 shrink-0 place-items-center rounded-full border border-white/20 transition-[transform,border-color] duration-250 hover:border-white/60 active:scale-95 disabled:opacity-30 ${focus}`
  return (
    <div className="flex items-center justify-between gap-4 border-t border-white/10 py-4">
      <span className={`${S} text-white/60`}>{label}</span>
      <span className="flex items-center gap-2">
        <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= 1} onClick={() => set(Math.max(1, value - 1))} className={btn}>
          <svg viewBox="0 0 12 12" className="size-3" aria-hidden><path d="M1 6h10" stroke="currentColor" /></svg>
        </button>
        <input inputMode="numeric" aria-label={label} value={draft}
          onChange={e => { const v = e.target.value.replace(/\D/g, ''); setDraft(v); if (+v >= 1) set(Math.min(Math.floor(+v), Number.MAX_SAFE_INTEGER)) }}
          onBlur={() => setDraft(String(value))}
          style={{ width: `${Math.max(3, draft.length) + 1}ch` }}
          className={`h-11 bg-transparent text-center ${M} ${NUM} rounded-sm ${focus}`} />
        <button type="button" aria-label={`More ${label.toLowerCase()}`} onClick={() => set(value + 1)} className={btn}>
          <svg viewBox="0 0 12 12" className="size-3" aria-hidden><path d="M1 6h10M6 1v10" stroke="currentColor" /></svg>
        </button>
      </span>
    </div>
  )
}

function Slip({ id, tracks, stems }: { id: Id; tracks: number; stems: number }) {
  const s = SERVICES.find(x => x.id === id)!
  const total = quote(id, tracks, stems)
  const base = id === 'stems' ? perTrack('master', 0) : perTrack(id, stems)
  const perStem = perTrack('stems', 1) - perTrack('stems', 0)
  const tr = `${tracks} ${tracks === 1 ? 'track' : 'tracks'}`
  const lines = [{ k: s.name, qty: tracks, unit: base, amt: base * tracks }]
  if (id === 'stems') lines.push({ k: 'Stems', qty: stems * tracks, unit: perStem, amt: total - base * tracks })
  const breakdown = id === 'stems' ? `(${gbp(base)} + ${gbp(perStem)} × ${stems} stems) × ${tr}` : `${gbp(base)} × ${tr}`
  const cell = 'py-3 text-right align-baseline'

  return (
    <div className="f-rise relative text-black drop-shadow-[0_30px_60px_rgba(0,0,0,0.7)]">
      <div className="f-edge bg-[#ecebe8] px-[clamp(20px,3vw,40px)] pb-10 pt-8">
        <div className="flex items-center justify-between">
          <span className={CAPS}>Quote</span>
          <span className={`${CAPS} text-black/50`}>Ricey</span>
        </div>
        <div className="mt-8 min-h-[7.5rem]">
          <table className={`w-full ${S} ${NUM}`}>
            <thead>
              <tr className={`${CAPS} text-black/50`}>
                <th className="pb-3 text-left font-light">Item</th>
                <th className="pb-3 text-right font-light">Qty</th>
                <th className="hidden pb-3 text-right font-light sm:table-cell">Unit</th>
                <th className="pb-3 text-right font-light">Amount</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => (
                <tr key={l.k + l.qty + l.unit} className="f-ink border-t border-black/15" style={{ animationDelay: `${i * 70}ms` }}>
                  <td className="py-3 pr-3 text-left">{l.k}</td>
                  <td className={`${cell} pl-3`}>{l.qty.toLocaleString('en-GB')}</td>
                  <td className={`${cell} hidden pl-3 text-black/55 sm:table-cell`}>{gbp(l.unit)}</td>
                  <td className={`${cell} pl-3`}>{gbp(l.amt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 border-t border-black pt-5">
          <div className="flex items-baseline justify-between gap-6">
            <span className={CAPS}>Total</span>
            <span key={total} className={`f-ink min-w-0 text-right [overflow-wrap:anywhere] ${XL} ${NUM}`}>{gbp(total)}</span>
          </div>
          <p key={breakdown} className={`f-ink mt-2 text-right ${S} ${NUM} text-black/55`}>{breakdown}</p>
        </div>
        <Link to="/contact" className={`${pill} mt-8 w-full bg-black text-[#ecebe8] hover:bg-black/85 focus-visible:outline-black`}>
          {id === 'master' ? 'Send your mix' : 'Send your stems'}
        </Link>
      </div>
    </div>
  )
}

export default function Services() {
  usePageTitle('Services')
  const [id, setId] = useState<Id>('master')
  const [tracks, setTracks] = useState(1)
  const [stems, setStems] = useState(6)
  const sel = SERVICES.find(s => s.id === id)!

  return (
    <div className="relative min-h-svh bg-black font-body text-[#ecebe8]">
      <style>{css}</style>

      {/* The frieze: released covers, quiet, fading into the page. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[72px] flex overflow-hidden opacity-40 [mask-image:linear-gradient(to_bottom,#000_30%,transparent)]">
        {[...work, ...work].slice(0, 16).map((c, i) => (
          <img key={i} src={c.art} alt="" className="aspect-square w-[clamp(96px,10vw,160px)] shrink-0 object-cover" />
        ))}
      </div>

      <section className={`relative grid gap-12 pb-24 pt-[clamp(180px,16vw,232px)] md:grid-cols-12 md:gap-x-6 ${G}`}>
        <div className="md:col-span-5 md:pt-24 lg:col-span-4">
          <h1 className={`${XL} mr-[-0.24em] uppercase tracking-[0.24em]`}>Services</h1>
          <div role="radiogroup" aria-label="Service" className="mt-10">
            {SERVICES.map(s => {
              const on = s.id === id
              return (
                <button key={s.id} type="button" role="radio" aria-checked={on} onClick={() => setId(s.id)}
                  className={`flex min-h-14 w-full items-center gap-4 border-t border-white/10 py-3 text-left transition-colors duration-200 ${on ? 'text-white' : 'text-white/50 hover:text-white/80'} ${focus}`}>
                  <span aria-hidden className={`size-2 shrink-0 rounded-full border transition-colors duration-200 ${on ? 'border-white bg-white' : 'border-white/40'}`} />
                  <span className={`flex-1 ${M}`}>{s.name}</span>
                  <span className={`${S} ${NUM}`}>{s.price} <span className="text-white/40">{s.unit}</span></span>
                </button>
              )
            })}
          </div>
          <p className={`min-h-[5.2em] border-t border-white/10 pt-4 ${S} text-white/60`}>{sel.desc}</p>
          <div className="mt-6">
            <Count label="Tracks" value={tracks} set={setTracks} />
            <div className={id === 'stems' ? '' : 'hidden md:block md:invisible'} inert={id !== 'stems'}>
              <Count label="Stems per track" value={stems} set={setStems} />
            </div>
          </div>
        </div>
        <div className="md:col-span-7 md:-mt-28 lg:col-span-6 lg:col-start-7">
          <Slip id={id} tracks={tracks} stems={stems} />
        </div>
      </section>

      <section className={`border-t border-white/10 py-24 ${G}`}>
        <h2 className={CAPS}>How it works</h2>
        <ol className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([t, d]) => (
            <li key={t} className="border-t border-white/15 pt-5">
              <p className={M}>{t}</p>
              <p className={`mt-2 ${S} text-white/60`}>{d}</p>
            </li>
          ))}
        </ol>
        <h2 className={`${CAPS} mt-20`}>What to send</h2>
        <dl className="mt-10 grid gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-4">
          {PREP.map(p => (
            <div key={p.title} className="border-t border-white/15 pt-5 lg:col-span-2">
              <dt className={M}>{p.title}</dt>
              <dd className={`mt-2 max-w-[48ch] ${S} text-white/60`}>{p.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={`border-t border-white/10 py-24 ${G}`}>
        <div className="flex flex-wrap items-center justify-between gap-6">
          <h2 className={CAPS}>Recent work</h2>
          <Link to="/before-after" className={`${pill} border border-white/30 hover:border-white/70`}>Hear the difference</Link>
        </div>
        <ul className="mt-10 grid grid-cols-4 gap-px sm:grid-cols-8">
          {work.slice(0, 8).map(c => (
            <li key={c.id}><img src={c.art} alt={`${c.title} by ${c.artist}`} className="aspect-square w-full object-cover" /></li>
          ))}
        </ul>
      </section>

      <section className={`border-t border-white/10 py-28 ${G}`}>
        <p className={`${XL} max-w-[22ch] text-balance`}>{CLOSING}</p>
        <Link to="/contact" className={`${pill} mt-10 bg-[#ecebe8] text-black hover:bg-white`}>Get in touch</Link>
      </section>
    </div>
  )
}
