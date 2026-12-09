// Reads every credit's Spotify plays and sends them to the Worker. Runs on GitHub Actions
// (.github/workflows/streams.yml): every 4 hours, when a credit is added, and from the admin's
// Update now. Cloudflare's free plan can't run a browser this long, GitHub can.
//
// It opens Spotify's public web player as a logged-out visitor: the search page to find a new
// credit's tracks, each track page for its play count (Spotify shows none under 1,000 plays).
//
//   API_URL=https://… STREAMS_KEY=… node scripts/streams.mts
//   DRY=1 FIND=1 node scripts/streams.mts   (find every credit by search, print, send nothing)
import { chromium, type Page } from 'playwright'
import { matchTracks, parsePlays, type Row } from '../worker/src/streams.ts'

type Credit = { id: string; title: string; artist: string; versions?: string[]; spotify?: string[] }

const API = (process.env.API_URL ?? 'https://ricey-api.ricey-api.workers.dev').replace(/\/$/, '')
const KEY = process.env.STREAMS_KEY ?? ''
const ONLY = (process.env.ONLY ?? '').split(',').filter(Boolean) // credit ids, or every credit
const LOAD_MS = 25_000
const DRY = !!process.env.DRY
const FIND = !!process.env.FIND
const COUNT_MS = 4_000 // after the title, how long a count may take before we take it as hidden

async function readTrack(page: Page, id: string): Promise<number | null> {
  await page.goto(`https://open.spotify.com/track/${id}`, { waitUntil: 'domcontentloaded', timeout: LOAD_MS })
  await page.waitForFunction(() => / song and lyrics /.test(document.title), undefined, { timeout: LOAD_MS })
  const el = await page.waitForSelector('[data-testid="playcount"]', { timeout: COUNT_MS }).catch(() => null)
  return el ? parsePlays(await el.textContent()) : null
}

async function search(page: Page, q: string): Promise<Row[]> {
  await page.goto(`https://open.spotify.com/search/${encodeURIComponent(q)}/tracks`, { waitUntil: 'domcontentloaded', timeout: LOAD_MS })
  if (!(await page.waitForSelector('[data-testid="tracklist-row"]', { timeout: LOAD_MS }).catch(() => null))) return []
  return page.$$eval('[data-testid="tracklist-row"]', rows =>
    rows.slice(0, 12).map(r => {
      const t = r.querySelector('a[href*="/track/"]')
      return {
        id: (t?.getAttribute('href') ?? '').split('/track/')[1]?.slice(0, 22) ?? '',
        title: t?.textContent ?? '',
        artists: [...r.querySelectorAll('a[href*="/artist/"]')].map(a => a.textContent).join(', '),
        duration: (r.textContent ?? '').match(/\d+:\d{2}(?!.*\d+:\d{2})/)?.[0] ?? '',
      }
    }),
  )
}

const all = (await (await fetch(`${API}/credits`, { cache: 'no-store' })).json()) as Credit[]
const credits = ONLY.length ? all.filter(c => ONLY.includes(c.id)) : all
const tracks: Record<string, number | null> = {}
const resolved: Record<string, string[]> = {}
const errors: string[] = []

const browser = await chromium.launch()
const page = await browser.newPage({ locale: 'en-GB' })
for (const c of credits) {
  let ids = FIND ? [] : (c.spotify ?? [])
  if (!ids.length) {
    try {
      // Spotify's field search finds edits a plain search misses ("Get Down - Radio-Edit").
      const lead = c.artist.split(',')[0].trim()
      ids = matchTracks(await search(page, `artist:${lead} track:${c.title}`), c)
      if (!ids.length) ids = matchTracks(await search(page, `${c.title} ${lead}`), c)
      if (ids.length) resolved[c.id] = ids
      else errors.push(`${c.title}: not found on Spotify`)
      if (FIND) {
        const same = (c.spotify ?? []).slice().sort().join(' ') === ids.slice().sort().join(' ')
        console.log(c.title, ids.join(' ') || 'NOT FOUND', same ? 'same as stored' : `DIFFERENT from stored ${(c.spotify ?? []).join(' ')}`)
      }
    } catch (e) {
      errors.push(`${c.title}: search failed (${(e as Error).message.split('\n')[0]})`)
    }
  }
  for (const id of FIND ? [] : ids) {
    try {
      tracks[id] = await readTrack(page, id)
      console.log(c.title, id, tracks[id] ?? 'under 1,000')
    } catch (e) {
      errors.push(`${c.title} ${id}: ${(e as Error).message.split('\n')[0]}`)
    }
  }
}
await browser.close()
if (DRY) process.exit(0)

const r = await fetch(`${API}/streams`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'x-streams-key': KEY },
  body: JSON.stringify({ tracks, resolved, errors, full: !ONLY.length }),
})
console.log('sent:', r.status, await r.text())
if (errors.length) console.log('not read:', errors.join('; '))
if (!r.ok) process.exit(1)
