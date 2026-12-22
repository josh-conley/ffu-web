import { Fragment } from 'react'
import { NavLink } from 'react-router-dom'
import { useNavHref } from '@/hooks/useNavHref'
import { ThemePicker } from './ThemePicker'
import { MobileNav } from './MobileNav'
import { NavMenu } from './NavMenu'
import { NAV, isGroup } from './nav'

// The header is intentionally ALWAYS dark (independent of the light/dark mode), so its text is fixed
// white rather than a surface token, on its own `header` background token (near-black; a skin may
// recolor it but must keep it dark enough for white text). The FFU red identity stays in the bottom
// rule and the active nav tab.
export function Header() {
  const hrefFor = useNavHref()
  return (
    <header className="sticky top-0 z-20 border-b-2 border-accent bg-header">
      {/* Full-width (no max-w cap): the brand subtext + 7-item nav need the whole width on desktop.
          Between md and xl there still isn't room for both, so the subtext steps aside (the logo
          and "FFU" stay) and the nav labels never wrap onto two lines. Below lg the labels drop a size
          and their padding and letter-spacing tighten, so all eight (Empire joined 2026-12-22) still
          fit at 768px. */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:gap-4">
        <NavLink to="/" className="flex min-w-0 items-center md:shrink-0 gap-2 sm:gap-2.5">
          <img src="/ffu-logo.png" alt="FFU" className="h-9 w-9 shrink-0 sm:h-11 sm:w-11" />
          <span className="flex min-w-0 flex-col leading-none">
            <span className="text-xl font-extrabold uppercase italic tracking-tight text-white sm:text-2xl">FFU</span>
            <span className="mt-0.5 truncate text-[0.55rem] md:max-xl:hidden font-semibold uppercase tracking-[0.1em] text-white/75 sm:text-[0.6rem] sm:tracking-[0.2em]">
              Fantasy Football Union
            </span>
          </span>
        </NavLink>
        {/* Desktop nav row (>=md): bare links inline, groups as dropdowns. Below md the hamburger
            drawer takes over and renders the same groups as titled sections. */}
        <nav className="hidden items-center gap-0.5 md:flex">
          {NAV.map((entry, i) =>
            isGroup(entry) ? (
              <Fragment key={entry.label}>
                {/* Rule before the FIRST menu, splitting the everyday pages from the grouped ones.
                    Derived from position, so nav.ts stays pure structure. */}
                {!isGroup(NAV[i - 1]!) && <span aria-hidden className="mx-1.5 h-5 w-px bg-white/15" />}
                <NavMenu group={entry} />
              </Fragment>
            ) : (
              <NavLink
                key={entry.to}
                to={hrefFor(entry)}
                end={entry.end}
                className={({ isActive }) =>
                  `whitespace-nowrap px-1 py-1.5 text-xs font-bold lg:px-3 lg:text-sm uppercase tracking-normal lg:tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                    isActive
                      ? 'bg-accent text-accent-fg'
                      : 'text-white/70 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                {entry.label}
              </NavLink>
            ),
          )}
          <ThemePicker />
        </nav>
        {/* Mobile controls (<md): theme picker + hamburger. */}
        <div className="flex items-center gap-1 md:hidden">
          <ThemePicker />
          <MobileNav entries={NAV} />
        </div>
      </div>
    </header>
  )
}
