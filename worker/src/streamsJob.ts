import { readCredits, writeCredits } from './credits'
import { isTrackId, type Plays } from './streams'

// The Spotify reading itself runs on GitHub Actions (scripts/streams.mts): Cloudflare's free
// plan stops a Worker after 10 ms of CPU, far less than a headless browser needs. The Worker
// keeps the results, and starts a run when a credit is added or the admin asks.

export const STREAMS_KEY = 'streams'
export type Stored = { at: string; tracks: Plays; errors?: string[] }

export const readStreams = async (kv: KVNamespace) => ((await kv.get(STREAMS_KEY, 'json')) as Stored | null) ?? { at: '', tracks: {} }

type Report = { tracks?: unknown; resolved?: unknown; errors?: unknown; full?: unknown }

// Merge a run's counts into the snapshot (a track not read keeps its last value) and keep the
// Spotify ids it found for credits that had none. `at` moves on a full run.
export async function storeReport(kv: KVNamespace, body: Report) {
  const tracks: Plays = {}
  for (const [id, n] of Object.entries((body.tracks && typeof body.tracks === 'object' ? body.tracks : {}) as Record<string, unknown>)) {
    if (isTrackId(id) && (n === null || (typeof n === 'number' && Number.isFinite(n) && n >= 0))) tracks[id] = n as number | null
  }
  const resolved = (body.resolved && typeof body.resolved === 'object' ? body.resolved : {}) as Record<string, unknown>
  const errors = Array.isArray(body.errors) ? body.errors.map(String).slice(0, 50) : []

  if (Object.keys(resolved).length) {
    const credits = await readCredits(kv)
    let changed = false
    for (const c of credits) {
      const ids = resolved[c.id]
      if (!c.spotify?.length && Array.isArray(ids) && ids.length && ids.every(isTrackId)) {
        c.spotify = ids.slice(0, 12) as string[]
        changed = true
      }
    }
    if (changed) await writeCredits(kv, credits)
  }

  const prev = await readStreams(kv)
  const next: Stored = {
    at: body.full === true ? new Date().toISOString() : prev.at || new Date().toISOString(),
    tracks: { ...prev.tracks, ...tracks },
    ...(errors.length > 0 && { errors }),
  }
  await kv.put(STREAMS_KEY, JSON.stringify(next))
  return { stored: Object.keys(tracks).length, errors: errors.length }
}

// Start a run on GitHub Actions (.github/workflows/streams.yml), for some credits or all.
export async function startRun(token: string, repo: string, only?: string[]) {
  const r = await fetch(`https://api.github.com/repos/${repo}/dispatches`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      accept: 'application/vnd.github+json',
      'user-agent': 'ricey-api',
      'content-type': 'application/json',
    },
    body: JSON.stringify({ event_type: 'streams', client_payload: { only: (only ?? []).join(',') } }),
  })
  if (!r.ok) throw new Error(`GitHub answered ${r.status}`)
}
