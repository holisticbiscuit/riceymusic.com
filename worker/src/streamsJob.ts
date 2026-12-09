import { readCredits, writeCredits } from './credits'
import { readSpotify } from './spotify'
import type { Plays } from './streams'

export const STREAMS_KEY = 'streams'
export type Stored = { at: string; tracks: Plays; errors?: string[] }

export const readStreams = async (kv: KVNamespace) => ((await kv.get(STREAMS_KEY, 'json')) as Stored | null) ?? { at: '', tracks: {} }

// Read Spotify for every credit (or only `ids`), keep the ids found for credits that had none,
// and merge the counts into the stored snapshot. A count that could not be read keeps its last
// value; `at` moves only when every credit was read.
export async function refreshStreams(env: { CREDITS: KVNamespace; BROWSER: Fetcher }, ids?: string[]) {
  const all = await readCredits(env.CREDITS)
  const some = ids ? all.filter(c => ids.includes(c.id)) : all
  if (!some.length) return { read: 0, errors: [] as string[] }
  const r = await readSpotify(env.BROWSER, some)

  if (Object.keys(r.resolved).length) {
    // Re-read: the admin may have saved while the browser was busy.
    const fresh = await readCredits(env.CREDITS)
    for (const c of fresh) if (!c.spotify?.length && r.resolved[c.id]) c.spotify = r.resolved[c.id]
    await writeCredits(env.CREDITS, fresh)
  }

  const prev = await readStreams(env.CREDITS)
  const read = Object.entries(r.tracks)
  const next: Stored = {
    at: ids || r.errors.length ? prev.at || new Date().toISOString() : new Date().toISOString(),
    tracks: { ...prev.tracks, ...r.tracks },
    ...(r.errors.length > 0 && { errors: r.errors }),
  }
  await env.CREDITS.put(STREAMS_KEY, JSON.stringify(next))
  return { read: read.length, errors: r.errors }
}
