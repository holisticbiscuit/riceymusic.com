// Streams for the credits page: which Spotify tracks belong to a credit, and how their play
// counts add up. Spotify shows a track's plays on its public page once it passes 1,000; below
// that it shows nothing, kept here as null.

export type Row = { id: string; title: string; artists: string; duration: string }
export type Plays = Record<string, number | null> // Spotify track id → plays
export type Snapshot = { at: string; tracks: Plays }

export const isTrackId = (s: unknown): s is string => typeof s === 'string' && /^[A-Za-z0-9]{22}$/.test(s)

// "Far Away - Radio-Edit", "Carry The World (Extended Mix)" and "far away radio edit" all read the same.
export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[()[\]\-–—_.,'’!?:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

// The search results that are this credit: same lead artist, and either the credited versions
// or, without any, the plain title (else a single edit of it, e.g. "Let Me Go - Radio-Edit").
export function matchTracks(rows: Row[], credit: { title: string; artist: string; versions?: string[] }): string[] {
  const lead = norm(credit.artist.split(',')[0])
  const mine = rows.filter(r => norm(r.artists).includes(lead))
  const t = norm(credit.title)
  if (credit.versions?.length) {
    const want = credit.versions.map(norm)
    return [...new Set(mine.filter(r => want.includes(norm(r.title))).map(r => r.id))]
  }
  const exact = mine.filter(r => norm(r.title) === t)
  if (exact.length) return [...new Set(exact.map(r => r.id))]
  const edit = mine.find(r => norm(r.title).startsWith(t + ' '))
  return edit ? [edit.id] : []
}

// "44,674" or "1.234.567" → 44674 / 1234567; anything without digits → null.
export function parsePlays(text: string | null | undefined): number | null {
  const d = String(text ?? '').replace(/\D/g, '')
  return d ? Number(d) : null
}

// A credit's plays: its tracks added up. The same recording listed on two releases shows the
// same pooled count on both, so equal counts are taken once.
export function creditPlays(ids: string[] | undefined, tracks: Plays): number {
  const seen = new Set<number>()
  let sum = 0
  for (const id of ids ?? []) {
    const n = tracks[id]
    if (n == null || seen.has(n)) continue
    seen.add(n)
    sum += n
  }
  return sum
}
