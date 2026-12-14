import { Link } from 'react-router'
import { EMAIL, INSTAGRAM, SOUNDCLOUD, SPOTIFY_TRACK } from '../content'
import { Mark } from './Moonrise'

const focus = 'outline-none focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-ink'

export function Footer() {
  const links: [string, string][] = [
    ['Instagram', INSTAGRAM],
    ['SoundCloud', SOUNDCLOUD],
    ['Spotify', SPOTIFY_TRACK],
  ]
  return (
    <footer className="relative z-10 border-t border-white/10 bg-black px-[clamp(20px,5vw,72px)] py-8 font-body text-[0.8125rem] text-white/50">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link to="/" aria-label="Ricey, home" className={`flex min-h-11 w-fit items-center rounded-sm text-white/50 transition-colors hover:text-white ${focus}`}>
          <Mark small className="size-6" />
        </Link>
        <nav aria-label="Elsewhere" className="flex flex-wrap gap-x-6">
          {links.map(([label, href]) => (
            <a key={label} href={href} target="_blank" rel="noopener" className={`flex min-h-11 items-center rounded-sm transition-colors hover:text-white ${focus}`}>{label}</a>
          ))}
          <a href={`mailto:${EMAIL}`} className={`flex min-h-11 items-center rounded-sm transition-colors hover:text-white ${focus}`}>{EMAIL}</a>
        </nav>
      </div>
    </footer>
  )
}
