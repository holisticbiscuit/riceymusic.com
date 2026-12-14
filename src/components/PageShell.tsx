import type { ReactNode } from 'react'
import { usePageTitle } from '../lib/usePageTitle'

// Inner-page frame: plain black, the title in wide thin capitals.
export function PageShell({
  eyebrow,
  title,
  children,
  wide,
}: {
  eyebrow?: string
  title: string
  children: ReactNode
  wide?: boolean // full-bleed content (the credits grid)
}) {
  usePageTitle(title)
  return (
    <div className="relative min-h-svh overflow-x-clip bg-black">
      <header className="relative px-5 pb-12 pt-32 text-center sm:px-8">
        {eyebrow && <p className="eyebrow text-white/55">{eyebrow}</p>}
        <h1 className="mt-5 mr-[-0.3em] font-wide text-[clamp(2rem,6vw,4.5rem)] font-extralight uppercase leading-none tracking-[0.3em] text-ink">{title}</h1>
      </header>
      <div className={wide ? 'relative' : 'relative mx-auto max-w-5xl px-5 pb-28 sm:px-8'}>{children}</div>
    </div>
  )
}
