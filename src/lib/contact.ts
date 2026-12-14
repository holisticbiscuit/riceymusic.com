// The Contact form's rules: fields, what makes it sendable, and the email it falls back to.
import { EMAIL, RATES } from '../content'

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
