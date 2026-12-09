import { useEffect, useState } from 'react'
import snapshot from '../data/streams.json'
import { API_URL } from './api'
import { SEED, type Credit } from './credits'

// Spotify plays per track id, read from Spotify's public track pages by the Worker every few
// hours. null: Spotify shows no count yet (it hides plays under 1,000).
export type Plays = Record<string, number | null>
export type Streams = { at: string; tracks: Plays }

const SNAPSHOT = snapshot as Streams
// A credit stored before it had Spotify ids falls back to the bundled ones.
const SEED_IDS = new Map(SEED.map(c => [c.id, c.spotify]))

// The live counts from the API. The bundled snapshot renders first and stays if the API is unreachable.
export function useStreams() {
  const [s, setS] = useState<Streams>(SNAPSHOT)
  useEffect(() => {
    if (!API_URL) return
    const ctl = new AbortController()
    fetch(`${API_URL}/streams`, { signal: ctl.signal })
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((x: Streams) => {
        if (x && x.tracks && Object.keys(x.tracks).length) setS({ at: x.at || SNAPSHOT.at, tracks: { ...SNAPSHOT.tracks, ...x.tracks } })
      })
      .catch(() => {})
    return () => ctl.abort()
  }, [])
  return s
}

// A credit's plays: its versions added up. The same recording listed on two releases shows one
// pooled count on both, so equal counts are taken once. (Same rule as worker/src/streams.ts.)
export function creditPlays(c: Credit, tracks: Plays): number {
  const seen = new Set<number>()
  let sum = 0
  for (const id of c.spotify ?? SEED_IDS.get(c.id) ?? []) {
    const n = tracks[id]
    if (n == null || seen.has(n)) continue
    seen.add(n)
    sum += n
  }
  return sum
}

export const totalPlays = (list: Credit[], tracks: Plays) => list.reduce((a, c) => a + creditPlays(c, tracks), 0)

// 815,778 → "816K"; 1,234,567 → "1.2M"; under 10,000 in full.
export const shortPlays = (n: number) =>
  n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e4 ? `${Math.round(n / 1e3)}K` : n.toLocaleString('en-GB')
