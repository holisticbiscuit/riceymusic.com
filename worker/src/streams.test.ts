import { describe, expect, it } from 'vitest'
import { creditPlays, matchTracks, norm, parsePlays, type Row } from './streams'

const row = (id: string, title: string, artists: string, duration = '3:00'): Row => ({ id, title, artists, duration })

describe('norm', () => {
  it('reads versions the same however they are written', () => {
    expect(norm('Far Away - Radio-Edit')).toBe(norm('Far Away (Radio Edit)'))
    expect(norm('Sergió')).toBe('sergio')
  })
})

describe('matchTracks', () => {
  it('takes the plain title by the lead artist', () => {
    const rows = [row('a', 'Years', 'Ricey', '9:40'), row('b', 'Years', 'Trikshaw'), row('c', 'Years', 'The Script')]
    expect(matchTracks(rows, { title: 'Years', artist: 'Ricey' })).toEqual(['a'])
  })
  it('keeps every copy of the same title (one recording on two releases)', () => {
    const rows = [row('a', 'Anemoia', 'Penultimate', '7:44'), row('b', 'Anemoia', 'Penultimate', '7:44'), row('c', 'Anemoia - Koppo Remix', 'Penultimate, Koppo')]
    expect(matchTracks(rows, { title: 'Anemoia', artist: 'Penultimate' })).toEqual(['a', 'b'])
  })
  it('falls back to a single edit when there is no plain title', () => {
    const rows = [row('a', 'Let Me Go - Radio-Edit', 'Dystil')]
    expect(matchTracks(rows, { title: 'Let Me Go', artist: 'Dystil' })).toEqual(['a'])
  })
  it('takes exactly the credited versions', () => {
    const rows = [row('a', 'Dale - Original Mix', 'Rommuser'), row('b', 'Dale - Radio Edit', 'Rommuser'), row('c', 'Dale Don Dale', 'Afro Nation')]
    expect(matchTracks(rows, { title: 'Dale', artist: 'Rommuser', versions: ['Dale - Radio Edit', 'Dale - Original Mix'] }).sort()).toEqual(['a', 'b'])
    const cw = [row('x', 'Carry The World', 'Lypo'), row('y', 'Carry The World (Extended Mix)', 'Lypo'), row('z', 'Carry The World (Remix)', 'Lypo')]
    expect(matchTracks(cw, { title: 'Carry The World', artist: 'Lypo', versions: ['Carry The World', 'Carry The World (Extended Mix)'] })).toEqual(['x', 'y'])
  })
  it('matches the lead artist of a collaboration', () => {
    expect(matchTracks([row('a', 'Get Down - Radio-Edit', 'Dystil, Miles Brower')], { title: 'Get Down', artist: 'Dystil, Miles Brower' })).toEqual(['a'])
  })
  it('finds nothing rather than a wrong track', () => {
    expect(matchTracks([row('a', 'Bohemian Rhapsody', 'Queen')], { title: 'Let Me Go', artist: 'Dystil' })).toEqual([])
  })
})

describe('parsePlays', () => {
  it('reads the number Spotify shows, or nothing', () => {
    expect(parsePlays('44,674')).toBe(44674)
    expect(parsePlays('1.234.567')).toBe(1234567)
    expect(parsePlays('')).toBeNull()
    expect(parsePlays(null)).toBeNull()
  })
})

describe('creditPlays', () => {
  it('adds versions, counts a pooled recording once, skips hidden counts', () => {
    expect(creditPlays(['a', 'b'], { a: 60004, b: null })).toBe(60004)
    expect(creditPlays(['a', 'b'], { a: 4760, b: 4760 })).toBe(4760)
    expect(creditPlays(['a', 'b'], { a: 2658, b: 900 })).toBe(3558)
    expect(creditPlays(undefined, {})).toBe(0)
  })
})
