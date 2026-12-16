import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { Mark } from './Sonder'
import { cn } from '../lib/utils'
import { EASE_SNAPPY } from '../lib/physics'

const LINKS: [string, string][] = [
  ['/credits', 'Credits'],
  ['/artist', 'Artist'],
  ['/before-after', 'Before / After'],
  ['/services', 'Services'],
  ['/about', 'About'],
  ['/worlds', 'Worlds'],
]

const focus = 'outline-none focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-ink'

export function Nav() {
  const { pathname } = useLocation()
  // The menu belongs to the page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === pathname

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpenOn(null)
    window.addEventListener('keydown', onKey)
    const root = document.documentElement
    root.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); root.style.overflow = '' }
  }, [open])

  return (
    <header className={cn('absolute inset-x-0 top-0 z-40 font-body text-ink', open && 'bg-black')}>
      <nav aria-label="Primary" className="flex h-[72px] items-center justify-between px-[clamp(20px,5vw,72px)]">
        <Link to="/" aria-label="Ricey, home" className={cn('sonder-turn flex min-h-11 items-center gap-3 rounded-sm', focus)}
          style={{ '--ease-snappy': EASE_SNAPPY } as React.CSSProperties}>
          <Mark small className="size-7 text-white" />
          <span aria-hidden className="mr-[-0.32em] font-wide text-[0.75rem] font-light tracking-[0.32em]">RICEY</span>
        </Link>
        <ul className="hidden items-center gap-8 md:flex lg:gap-10">
          {LINKS.map(([to, label]) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  cn('rounded-sm text-[0.8125rem] tracking-[0.02em] transition-colors duration-200 hover:text-white', isActive ? 'text-white' : 'text-white/60', focus)
                }
              >
                {label}
              </NavLink>
            </li>
          ))}
          <li>
            <NavLink
              to="/contact"
              className={cn('inline-flex h-9 items-center rounded-full border border-white/30 px-5 text-[0.8125rem] tracking-[0.02em] transition-colors duration-200 hover:border-white/70 aria-[current=page]:border-white/70', focus)}
            >
              Contact
            </NavLink>
          </li>
        </ul>
        <button
          type="button"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpenOn(open ? null : pathname)}
          className={cn('-mr-3 grid size-11 place-items-center rounded-sm md:hidden', focus)}
        >
          <span className="relative block h-2 w-6">
            <span className={cn('absolute inset-x-0 top-0 h-px bg-current transition-transform duration-200', open && 'translate-y-[3.5px] rotate-45')} />
            <span className={cn('absolute inset-x-0 bottom-0 h-px bg-current transition-transform duration-200', open && '-translate-y-[3.5px] -rotate-45')} />
          </span>
        </button>
      </nav>
      {open && (
        <div id="mobile-menu" className="h-[calc(100svh-72px)] overflow-y-auto border-t border-white/10 bg-black px-[clamp(20px,5vw,72px)] pb-8 pt-2 md:hidden">
          {[...LINKS, ['/contact', 'Contact'] as [string, string]].map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn('flex min-h-14 items-center border-b border-white/[0.08] font-wide text-lg font-light uppercase tracking-[0.2em] transition-colors', isActive ? 'text-white' : 'text-white/60', focus)
              }
            >
              {label}
            </NavLink>
          ))}
        </div>
      )}
    </header>
  )
}
