// The one list of the site's pages, for the header row and the phone menu alike.
export interface NavItem {
  to: string
  label: string
  end: boolean
  /** Reads `?year=`: navigating here carries the season being looked at. */
  seasonScoped: boolean
}

export const NAV: readonly NavItem[] = [
  { to: '/', label: 'Home', end: true, seasonScoped: false },
  { to: '/matchups', label: 'Matchups', end: false, seasonScoped: true },
  { to: '/standings', label: 'Standings', end: false, seasonScoped: true },
  { to: '/drafts', label: 'Drafts', end: false, seasonScoped: true },
  { to: '/members', label: 'Members', end: false, seasonScoped: false },
  { to: '/transactions', label: 'Transactions', end: false, seasonScoped: true },
]
