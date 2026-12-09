import puppeteer, { type Browser, type Page } from '@cloudflare/puppeteer'
import { matchTracks, parsePlays, type Plays, type Row } from './streams'
import type { Credit } from './credits'

// Reads Spotify's public web player in Cloudflare's headless browser, the way a logged-out
// visitor sees it: track pages for play counts, the search page to find a new credit's tracks.

const LOAD_MS = 20_000
// After the page has its title, how long a play count may take to appear before we take it
// that Spotify is hiding it (under 1,000 plays).
const COUNT_MS = 3_000

// Run inside the browser, so they are source text (the Worker has no DOM types).
const TITLE_READY = '/ song and lyrics /.test(document.title)'
const PLAYCOUNT = `document.querySelector('[data-testid="playcount"]')?.textContent ?? null`
const ROWS = `[...document.querySelectorAll('[data-testid="tracklist-row"]')].slice(0, 12).map(r => {
  const t = r.querySelector('a[href*="/track/"]')
  return {
    id: ((t && t.getAttribute('href')) || '').split('/track/')[1]?.slice(0, 22) || '',
    title: (t && t.textContent) || '',
    artists: [...r.querySelectorAll('a[href*="/artist/"]')].map(a => a.textContent).join(', '),
    duration: ((r.textContent || '').match(/\\d+:\\d{2}(?!.*\\d+:\\d{2})/) || [''])[0],
  }
})`

async function track(page: Page, id: string): Promise<number | null> {
  await page.goto(`https://open.spotify.com/track/${id}`, { waitUntil: 'domcontentloaded', timeout: LOAD_MS })
  await page.waitForFunction(TITLE_READY, { timeout: LOAD_MS })
  const el = await page.waitForSelector('[data-testid="playcount"]', { timeout: COUNT_MS }).catch(() => null)
  return el ? parsePlays((await page.evaluate(PLAYCOUNT)) as string | null) : null
}

async function search(page: Page, q: string): Promise<Row[]> {
  await page.goto(`https://open.spotify.com/search/${encodeURIComponent(q)}/tracks`, { waitUntil: 'domcontentloaded', timeout: LOAD_MS })
  const found = await page.waitForSelector('[data-testid="tracklist-row"]', { timeout: LOAD_MS }).catch(() => null)
  if (!found) return []
  return (await page.evaluate(ROWS)) as Row[]
}

export type ReadResult = { tracks: Plays; resolved: Record<string, string[]>; errors: string[] }

// For each credit: find its Spotify tracks if it has none yet, then read every track's plays.
// A page that fails is left out (the last good number stays), never counted as zero.
export async function readSpotify(binding: Fetcher, credits: Credit[]): Promise<ReadResult> {
  const out: ReadResult = { tracks: {}, resolved: {}, errors: [] }
  let browser: Browser | null = null
  try {
    browser = await puppeteer.launch(binding)
    const page = await browser.newPage()
    for (const c of credits) {
      let ids = c.spotify ?? []
      if (!ids.length) {
        try {
          ids = matchTracks(await search(page, `${c.title} ${c.artist.split(',')[0]}`), c)
          if (ids.length) out.resolved[c.id] = ids
          else out.errors.push(`${c.title}: not found on Spotify`)
        } catch (e) {
          out.errors.push(`${c.title}: search failed (${(e as Error).message})`)
        }
      }
      for (const id of ids) {
        try {
          out.tracks[id] = await track(page, id)
        } catch (e) {
          out.errors.push(`${c.title} ${id}: ${(e as Error).message}`)
        }
      }
    }
  } finally {
    await browser?.close().catch(() => {})
  }
  return out
}
