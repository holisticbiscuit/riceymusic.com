// Transmission: the Sonder mark sits above a hairline form. Sending turns the centre; once sent,
// it settles as the diamond and a thin signal line draws up into the sky. A failed send turns it
// back and dims it.
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { ORDER, ORIGIN, SONDER, Shapes, TURNED, unturned } from '../components/Sonder'
import { EMAIL } from '../content'
import { API_URL } from '../lib/api'
import { INTRO, PLACEHOLDERS, SERVICES, bodyOf, mailto, missingHint, ready, subjectOf, type Form } from '../lib/contact'
import { EASE_SMOOTH } from '../lib/physics'
import { usePageTitle } from '../lib/usePageTitle'

type Status = 'idle' | 'sending' | 'sent' | 'failed'
// The centre answers the send: a plain square while waiting, turning while it goes, the diamond once
// sent, back and dimmed if it failed. CSS transitions, so a change mid-turn turns from where it is.
const CENTRE: Record<Status, { transform: string; opacity: number; ms: number }> = {
  idle: { transform: unturned(SONDER), opacity: 1, ms: 1200 },
  sending: { transform: 'rotate(30deg) scale(0.9)', opacity: 1, ms: 2400 },
  sent: { transform: TURNED, opacity: 1, ms: 1200 },
  failed: { transform: unturned(SONDER), opacity: 0.35, ms: 1600 },
}
const TOP = 50 - SONDER.diamond / Math.SQRT2 // the diamond's top point
const D = SONDER.diamond
const focus = 'outline-none focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#ecebe8]'
const display = 'mr-[-0.32em] font-wide font-extralight uppercase tracking-[0.32em] text-[clamp(1.375rem,2.4vw,2rem)] leading-tight'
const small = 'text-[0.8125rem] tracking-[0.02em]'
const pill = `inline-flex min-h-11 items-center justify-center rounded-full px-6 ${small} transition-[opacity,border-color,color] duration-250 ${focus}`
const empty: Form = { name: '', email: '', track: '', link: '', note: '', svc: SERVICES[0].name }
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function Horizon({ status }: { status: Status }) {
  const id = useId().replace(/:/g, '')
  const mark = useRef<SVGSVGElement>(null)
  // One arrival: the eight places light in their loose order.
  useLayoutEffect(() => {
    if (reduced() || !mark.current) return
    ORDER.forEach((sq, k) => mark.current?.querySelector(`[data-square="${sq}"]`)?.animate(
      [{ opacity: 0, transform: 'scale(0.6)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 250 + k * 80, easing: EASE_SMOOTH, fill: 'backwards' }))
  }, [])
  const sent = status === 'sent'
  const c = CENTRE[status]
  return (
    <svg ref={mark} viewBox="10 -12 80 102" className="mx-auto block w-[clamp(84px,9vw,120px)] overflow-visible" fill="#fff" aria-hidden>
      <defs>
        <linearGradient id={`${id}s`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-10" y2={TOP}>
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.75" />
        </linearGradient>
      </defs>
      {/* The signal: drawn from the diamond's top up into the sky once the message is out. */}
      <line x1="50" x2="50" y1={TOP - 2} y2="-10" stroke={`url(#${id}s)`} strokeWidth="0.45"
        pathLength={1} strokeDasharray="1 1" strokeDashoffset={sent ? 0 : 1}
        className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-[1400ms]"
        style={{ transitionDelay: sent ? '900ms' : '0ms', transitionTimingFunction: EASE_SMOOTH }} />
      <Shapes centre={false} />
      <rect data-centre x={50 - D / 2} y={50 - D / 2} width={D} height={D}
        className="motion-safe:transition-[transform,opacity]"
        style={{ ...ORIGIN, transform: c.transform, opacity: c.opacity, transitionDuration: `${c.ms}ms`, transitionTimingFunction: EASE_SMOOTH }} />
    </svg>
  )
}

function Field({ k, label, f, set, type = 'text', auto, inputMode, wide }: {
  k: 'name' | 'email' | 'track' | 'link' | 'note'; label: string; f: Form; set: (k: keyof Form, v: string) => void
  type?: string; auto?: string; inputMode?: 'url' | 'email'; wide?: boolean
}) {
  return (
    <label className={`group block ${wide ? 'md:col-span-2' : ''}`}>
      <span className={`block ${small} text-white/50 transition-colors duration-200 group-focus-within:text-white/80`}>{label}</span>
      {k === 'note' ? (
        <textarea name={k} rows={3} value={f[k]} onChange={e => set(k, e.target.value)} placeholder={PLACEHOLDERS[k]} spellCheck
          className="mt-1 block w-full resize-y rounded-none border-0 border-b border-white/15 bg-transparent py-3 text-[1rem] text-[#ecebe8] outline-none transition-colors duration-200 placeholder:text-white/25 focus:border-white/70" />
      ) : <input name={k} type={type} value={f[k]} onChange={e => set(k, e.target.value)} placeholder={PLACEHOLDERS[k]}
        autoComplete={auto ?? 'off'} inputMode={inputMode}
        className="mt-1 h-12 w-full rounded-none border-0 border-b border-white/15 bg-transparent text-[1rem] text-[#ecebe8] outline-none transition-colors duration-200 placeholder:text-white/25 focus:border-white/70" />}
    </label>
  )
}

function Copy() {
  const [done, setDone] = useState(false)
  return (
    <button type="button" onClick={() => { void navigator.clipboard?.writeText(EMAIL); setDone(true); setTimeout(() => setDone(false), 1600) }}
      className={`${pill} border border-white/25 text-white/70 hover:border-white/70 hover:text-white`}>
      <span aria-live="polite">{done ? 'Copied' : 'Copy'}</span>
    </button>
  )
}

export default function Contact() {
  usePageTitle('Contact')
  const [f, setF] = useState<Form>(empty)
  const [status, setStatus] = useState<Status>('idle')
  const [problem, setProblem] = useState('')
  const sky = useRef<HTMLDivElement>(null)
  const sentHead = useRef<HTMLHeadingElement>(null)
  const trackIn = useRef<HTMLDivElement>(null)
  const ok = ready(f)
  const set = (k: keyof Form, v: string) => { setF(p => ({ ...p, [k]: v })) }

  // Sent through the site's API, so it works without an email app. Without the API (or if it
  // fails) the visitor's own email app opens with the message written.
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!ok || status === 'sending') return
    if (!API_URL) {
      window.location.href = mailto(subjectOf(f), bodyOf(f))
      return
    }
    const website = String(new FormData(e.currentTarget).get('website') ?? '') // left empty by people; bots fill it in
    sky.current?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' })
    setStatus('sending')
    setProblem('')
    try {
      const r = await fetch(`${API_URL}/contact`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: f.name, email: f.email, track: f.track, service: f.svc, link: f.link, note: f.note, website }),
      })
      if (!r.ok) throw new Error(((await r.json().catch(() => null)) as { error?: string } | null)?.error ?? 'It didn’t send.')
      setStatus('sent')
      requestAnimationFrame(() => sentHead.current?.focus({ preventScroll: true }))
    } catch (err) {
      setProblem((err as Error).message === 'Failed to fetch' ? 'It didn’t send. Check your connection.' : (err as Error).message)
      setStatus('failed')
    }
  }
  function another() {
    setF(p => ({ ...p, track: '', link: '', note: '' }))
    setStatus('idle')
    requestAnimationFrame(() => trackIn.current?.querySelector('input')?.focus())
  }

  return (
    <div className="relative min-h-svh bg-black font-body text-[#ecebe8] antialiased">
      <div className="px-[clamp(20px,5vw,72px)] pb-[clamp(56px,8vw,96px)]">
        <div className="mx-auto max-w-[760px]">
        <div ref={sky} className="pt-[clamp(132px,16vh,160px)]">
          <Horizon status={status} />
        </div>

        {status === 'sent' ? (
          <section className="mt-12 text-center motion-safe:animate-[f-in_900ms_ease-out_1200ms_backwards]" style={{ animationTimingFunction: EASE_SMOOTH }}>
            <h1 ref={sentHead} tabIndex={-1} className={`${display} outline-none`}>Sent.</h1>
            <p className="mx-auto mt-5 max-w-[34rem] text-[1rem] leading-relaxed text-white/60">
              Thanks, {f.name.trim()}. I’ll listen to {f.track.trim()} and reply to {f.email.trim()}.
            </p>
            <button type="button" onClick={another} className={`${pill} mt-10 border border-white/30 hover:border-white/70`}>Send another track</button>
          </section>
        ) : (
          <>
            <header className="mt-12 text-center">
              <h1 className={display}>Send a track</h1>
              <p className="mx-auto mt-5 max-w-[30rem] text-[1rem] leading-relaxed text-white/55">{INTRO}</p>
            </header>

            <form onSubmit={send} noValidate aria-busy={status === 'sending'}
              className={`mt-14 grid grid-cols-1 gap-x-10 gap-y-8 transition-opacity duration-500 md:grid-cols-2 ${status === 'sending' ? 'opacity-40' : ''}`}>
              <Field k="name" label="Name" f={f} set={set} auto="name" />
              <Field k="email" label="Email" f={f} set={set} type="email" auto="email" inputMode="email" />
              <div ref={trackIn}><Field k="track" label="Track" f={f} set={set} /></div>
              <Field k="link" label="Link to files" f={f} set={set} type="url" inputMode="url" auto="url" />

              <fieldset className="md:col-span-2">
                <legend className={`${small} text-white/50`}>Service</legend>
                <div className="mt-3 grid grid-cols-1 md:grid-cols-3 md:gap-4">
                  {SERVICES.map(s => {
                    const on = f.svc === s.name
                    return (
                      <label key={s.name} className={`flex min-h-14 cursor-pointer items-center justify-between gap-4 border-b py-3 transition-colors duration-200 has-[:focus-visible]:outline has-[:focus-visible]:outline-1 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-[#ecebe8] md:flex-col md:items-start md:justify-start md:gap-1 ${on ? 'border-white/70 text-[#ecebe8]' : 'border-white/15 text-white/45 hover:text-white/75'}`}>
                        <input type="radio" name="svc" value={s.name} checked={on} onChange={() => set('svc', s.name)} className="sr-only" />
                        <span className="text-[1rem]">{s.name}</span>
                        <span className={`${small} tabular-nums`}>{s.price} {s.unit}</span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>

              <Field k="note" label="Note" f={f} set={set} wide />

              {/* Honeypot: people never see or reach it. */}
              <div aria-hidden className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
                <label>Website<input name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" /></label>
              </div>

              <div className="flex flex-col-reverse items-stretch gap-4 md:col-span-2 md:flex-row md:items-center md:justify-between">
                <p role="status" className={`${small} text-white/50 md:max-w-[26rem]`}>
                  {status === 'failed'
                    ? <>{problem} <a href={mailto(subjectOf(f), bodyOf(f))} className={`text-[#ecebe8] underline underline-offset-4 ${focus}`}>Send it from your email app instead</a>.</>
                    : !ok ? missingHint(f) : ''}
                </p>
                <button type="submit" disabled={!ok || status === 'sending'}
                  className={`${pill} h-12 bg-[#ecebe8] px-10 text-black disabled:cursor-not-allowed disabled:opacity-35 enabled:hover:bg-white`}>
                  {status === 'sending' ? 'Sending…' : 'Send'}
                </button>
              </div>
            </form>
          </>
        )}

        <div className="mt-16 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 border-t border-white/10 pt-8">
          <a href={mailto()} className={`break-all rounded-sm text-[1rem] text-white/70 transition-colors duration-200 hover:text-white ${focus}`}>{EMAIL}</a>
          <Copy />
        </div>
        </div>
      </div>
      <style>{'@keyframes f-in{from{opacity:0;transform:translateY(10px)}}'}</style>
    </div>
  )
}
