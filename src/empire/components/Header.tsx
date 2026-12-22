import { useState } from 'react'
import { NavLink, useSearchParams } from 'react-router-dom'
import { FaBars, FaCrown, FaTimes } from 'react-icons/fa'
import { NAV, type NavItem } from './nav'
import { ThemeToggle } from './ThemeToggle'

/** A season page's link carries the season being looked at, so one season can be explored across pages. */
function useHref(): (item: NavItem) => string {
  const [params] = useSearchParams()
  const year = params.get('year')
  return (item) => (item.seasonScoped && year ? `${item.to}?year=${year}` : item.to)
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `block whitespace-nowrap px-3 py-2.5 text-sm font-bold uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 md:py-1.5 ${
    isActive ? 'bg-white text-black' : 'text-white/70 hover:bg-white/10 hover:text-white'
  }`

/** Always black, in light mode too, with a white rule underneath: the Empire logo's colors. */
export function Header() {
  const href = useHref()
  const [open, setOpen] = useState(false)
  return (
    <header className="sticky top-0 z-20 border-b-2 border-header-rule bg-header">
      <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <NavLink to="/" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
          <FaCrown aria-hidden className="size-7 text-white sm:size-8" />
          <span className="flex flex-col leading-none">
            <span className="text-xl font-extrabold uppercase italic tracking-tight text-white sm:text-2xl">FFU Empire</span>
            <span className="mt-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-white/70">Dynasty league · est. 2019</span>
          </span>
        </NavLink>
        <nav aria-label="Main" className="hidden items-center gap-0.5 md:flex">
          {NAV.map((item) => (
            <NavLink key={item.to} to={href(item)} end={item.end} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
          <ThemeToggle />
        </nav>
        <div className="flex items-center md:hidden">
          <ThemeToggle />
          <button
            type="button"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((o) => !o)}
            className="flex size-11 items-center justify-center text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            {open ? <FaTimes aria-hidden /> : <FaBars aria-hidden />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Main" className="border-t border-white/10 px-2 pb-2 md:hidden">
          {NAV.map((item) => (
            <NavLink key={item.to} to={href(item)} end={item.end} className={linkClass} onClick={() => setOpen(false)}>
              {item.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  )
}
