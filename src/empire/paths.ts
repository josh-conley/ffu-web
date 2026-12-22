// The Empire league is the /empire section of ffunion.com. Every in-app link is built through
// empirePath, so the section's root is written down once.
export const EMPIRE_ROOT = '/empire'

/** A path within the section: `/matchups?year=2025` → `/empire/matchups?year=2025`, `/` → `/empire`. */
export const empirePath = (path: string): string => (path === '/' ? EMPIRE_ROOT : `${EMPIRE_ROOT}${path}`)
