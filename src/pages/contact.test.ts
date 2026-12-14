import { describe, expect, it } from 'vitest'
import { EMAIL } from '../content'
import { bodyOf, mailto, missingHint, ready, type Form } from '../lib/contact'

const full: Form = { name: 'A', email: 'a@b.co', track: 'T', link: 'https://x', note: '', svc: 'Mastering' }

describe('contact form rules', () => {
  it('is ready only with name, valid email, track and link', () => {
    expect(ready(full)).toBe(true)
    expect(ready({ ...full, name: ' ' })).toBe(false)
    expect(ready({ ...full, email: 'nope' })).toBe(false)
    expect(ready({ ...full, track: '' })).toBe(false)
    expect(ready({ ...full, link: '' })).toBe(false)
    expect(ready({ ...full, note: '' })).toBe(true)
  })
  it('hints at a bad email first, otherwise the missing fields', () => {
    expect(missingHint({ ...full, email: 'x@' })).toBe('Check your email address')
    expect(missingHint({ ...full, email: '', name: '' })).toBe('Name, email, title and link needed')
  })
  it('writes the email body, with the note only when given', () => {
    expect(bodyOf(full)).toBe('Hi Ricey,\n\nTrack: T\nService: Mastering\nFiles: https://x\n\nA')
    expect(bodyOf({ ...full, note: ' hi ' })).toContain('Hi Ricey,\n\nhi\n\nTrack: T')
  })
  it('builds mailto links', () => {
    expect(mailto()).toBe(`mailto:${EMAIL}`)
    expect(mailto('a b', 'c&d')).toBe(`mailto:${EMAIL}?subject=a%20b&body=c%26d`)
  })
})
