import { EMPIRE_ROOT, empirePath } from './paths'

// The section's pages, for ffu-web's header (one "Empire" menu) and its phone drawer. One of the
// two modules ffu-web may import from Empire (eslint.config.js): the shape is declared here, not
// borrowed from ffu-web's nav types, so the dependency only ever points one way.

interface EmpireNavItem {
  to: string
  label: string
  end: boolean
  /** Reads `?year=`: moving between these pages carries the season being looked at. */
  seasonScoped: boolean
}

/** The menu's label and the suffix of every Empire tab title. */
export const EMPIRE_SECTION = { root: EMPIRE_ROOT, label: 'Empire', title: 'FFU Empire' } as const

export const EMPIRE_NAV: readonly EmpireNavItem[] = [
  { to: EMPIRE_ROOT, label: 'Home', end: true, seasonScoped: false },
  { to: empirePath('/matchups'), label: 'Matchups', end: false, seasonScoped: true },
  { to: empirePath('/standings'), label: 'Standings', end: false, seasonScoped: true },
  { to: empirePath('/drafts'), label: 'Drafts', end: false, seasonScoped: true },
  { to: empirePath('/members'), label: 'Members', end: false, seasonScoped: false },
  { to: empirePath('/transactions'), label: 'Transactions', end: false, seasonScoped: true },
]
