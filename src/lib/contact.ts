// The Contact form's rules: fields, what makes it sendable, and the email it falls back to.
import type { CSSProperties } from 'react'
import { EMAIL, RATES } from '../content'
import { SONDER, TURNED, unturned } from '../components/Sonder'

export const INTRO = 'Sending a track for mastering, or just want to talk music. Either way, it reaches me directly.'
export const SERVICES = [
  { name: 'Mastering', price: RATES[0].price, unit: RATES[0].unit, line: 'A finished mix, mastered for release.' },
  { name: 'Stem mastering', price: RATES[1].price, unit: RATES[1].unit, line: 'Mastered from stems for more control.' },
  { name: 'Mixing & mastering', price: '£300', unit: '/ track', line: 'From your stems to the release master.' },
]
export const PLACEHOLDERS = { name: 'Artist name', email: 'So I can reply', track: 'Track title', link: 'Dropbox, Google Drive or WeTransfer', note: 'Reference tracks, release date' }
export type Form = { name: string; email: string; track: string; link: string; note: string; svc: string }

export const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim())
export const ready = (f: Form) => Boolean(f.name.trim() && emailOk(f.email) && f.track.trim() && f.link.trim())
export const missingHint = (f: Form) => (f.email.trim() && !emailOk(f.email) ? 'Check your email address' : 'Name, email, title and link needed')
export const subjectOf = (f: Form) => `${f.svc}: ${f.track}`
export const bodyOf = (f: Form) => `Hi Ricey,\n\n${f.note.trim() ? f.note.trim() + '\n\n' : ''}Track: ${f.track}\nService: ${f.svc}\nFiles: ${f.link}\n\n${f.name}`
export const mailto = (subject?: string, body?: string) => {
  const q = [subject && `subject=${encodeURIComponent(subject)}`, body && `body=${encodeURIComponent(body)}`].filter(Boolean).join('&')
  return `mailto:${EMAIL}${q ? `?${q}` : ''}`
}

// The Sonder centre answers the send: a plain square while waiting, turning while it goes, the
// diamond once sent, back and dimmed if it failed. A CSS transition, so a change mid-turn turns
// from where it is; under reduced motion it changes at once.
export type Status = 'idle' | 'sending' | 'sent' | 'failed'
const CENTRE: Record<Status, { transform: string; opacity: number; ms: number }> = {
  idle: { transform: unturned(SONDER), opacity: 1, ms: 1200 },
  sending: { transform: 'rotate(30deg) scale(0.9)', opacity: 1, ms: 2400 },
  sent: { transform: TURNED, opacity: 1, ms: 1200 },
  failed: { transform: unturned(SONDER), opacity: 0.35, ms: 1600 },
}
export const centreStyle = (status: Status, reduce: boolean): CSSProperties => {
  const c = CENTRE[status]
  return { transform: c.transform, opacity: c.opacity, transitionProperty: 'transform, opacity', transitionDuration: `${reduce ? 0 : c.ms}ms` }
}
