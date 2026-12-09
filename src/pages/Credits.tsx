import { useEffect, useState } from 'react'
import { PageShell } from '../components/PageShell'
import { sortRoles, useCredits, type Credit } from '../lib/credits'
import { creditPlays, shortPlays, totalPlays, useStreams } from '../lib/streams'
import { cn } from '../lib/utils'

const fmt = (n: number) => n.toLocaleString('en-GB')

// Counts up to the total once; shows it at once with reduced motion.
function useCountUp(to: number, ms = 1600) {
  const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const [n, setN] = useState(0)
  useEffect(() => {
    if (still) return
    let raf = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms)
      setN(Math.round(to * (1 - Math.pow(1 - k, 4))))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to, ms, still])
  return still ? to : n
}

// One cover with its title, Ricey's roles on it and its streams, all at rest. The tile opens
// the release.
function Tile({ c, plays }: { c: Credit; plays: number }) {
  const engineering = sortRoles(c.roles).filter(r => r === 'Mixing' || r === 'Mastering')
  const body = (
    <>
      {c.art && <img src={c.art} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]" />}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3 sm:p-4">
        <div className="min-w-0">
          <p className="truncate font-display text-[0.95rem] leading-tight text-ink sm:text-lg">{c.title}</p>
          <p className="mt-0.5 truncate font-mono text-[0.55rem] uppercase tracking-[0.16em] text-scarf-text sm:text-[0.6rem]">
            {(engineering.length ? engineering : sortRoles(c.roles).slice(0, 1)).join(' · ')}
          </p>
        </div>
        <p className="shrink-0 text-right font-mono text-[0.7rem] tabular-nums lining-nums text-ink sm:text-[0.8rem]">
          {plays ? shortPlays(plays) : <span className="text-white/45" title="Spotify shows plays from 1,000">&lt;1K</span>}
        </p>
      </div>
    </>
  )
  const cls = 'group relative block aspect-square w-full overflow-hidden bg-scarf-deep'
  return c.url ? (
    <a href={c.url} target="_blank" rel="noopener" aria-label={`${c.title} by ${c.artist}, ${plays ? `${fmt(plays)} streams` : 'under 1,000 streams'}`} className={cls}>{body}</a>
  ) : (
    <div className={cls}>{body}</div>
  )
}

export default function Credits() {
  const credits = useCredits()
  const { tracks } = useStreams()
  const [sort, setSort] = useState<'new' | 'top'>('new')
  const total = totalPlays(credits, tracks)
  const n = useCountUp(total)
  const list = sort === 'top' ? [...credits].sort((a, b) => creditPlays(b, tracks) - creditPlays(a, tracks)) : credits

  return (
    <PageShell eyebrow={`${credits.length} releases`} title="Credits" wide>
      <div className="relative -mt-6 px-5 pb-10 text-center sm:px-8">
        <p className="font-heading text-[clamp(1.6rem,3vw,2.25rem)] leading-none text-ink">
          <span className="tabular-nums lining-nums" aria-hidden>{fmt(n)}</span>
          <span className="sr-only">{fmt(total)}</span> <span className="text-ink-soft/70">total streams</span>
        </p>
      </div>
      <div className="flex justify-center pb-5">
        <div role="group" aria-label="Sort" className="inline-flex rounded-full border border-white/15 p-1">
          {(['new', 'top'] as const).map(k => (
            <button
              key={k}
              type="button"
              aria-pressed={sort === k}
              onClick={() => setSort(k)}
              className={cn('min-h-9 rounded-full px-4 font-mono text-[0.62rem] uppercase tracking-[0.18em] transition-colors', sort === k ? 'bg-ink text-black' : 'text-white/60 hover:text-ink')}
            >
              {k === 'new' ? 'Newest' : 'Most streamed'}
            </button>
          ))}
        </div>
      </div>
      <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
        {list.map(c => (
          <li key={c.id}><Tile c={c} plays={creditPlays(c, tracks)} /></li>
        ))}
      </ul>
    </PageShell>
  )
}
