import type { Tier } from '@/config'
import { LEAGUE_STYLES } from './leagues'

// Shared form-control styling (Charter DRY — selects + segmented toggles were styled ad-hoc on
// every page). Sharp corners to match the table/broadcast aesthetic; tokens for light+dark.

/** Native <select> / dropdown. Comfortable 44px tap target on mobile, denser on >=md. */
export const SELECT =
  'min-h-11 border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:min-h-0'

/**
 * Segmented / toggle button. Active = solid FFU red; both states are bordered so toggling
 * doesn't shift layout by a pixel. 44px tap target on mobile, denser on >=md.
 */
const SEG_BASE =
  'inline-flex min-h-11 items-center border px-3 py-1.5 text-sm font-bold uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:min-h-0'

export function segButton(active: boolean): string {
  return active
    ? `${SEG_BASE} border-accent bg-accent text-accent-fg`
    : `${SEG_BASE} border-border bg-surface text-muted hover:bg-surface-2 hover:text-text`
}

/** A segmented toggle for picking a league, in that league's color: filled when picked, its
 *  readable tint otherwise, so the choice doubles as the league's banner. */
export function leagueSegButton(tier: Tier, active: boolean): string {
  const style = LEAGUE_STYLES[tier]
  return active
    ? `${SEG_BASE} ${style.border} ${style.solidHeader}`
    : `${SEG_BASE} border-border bg-surface ${style.readableText} hover:bg-surface-2`
}

/**
 * Standalone action button (e.g. "Copy image") — bordered like a select rather than filled like a
 * segmented toggle, so an action doesn't read as a selected state. Same 44px tap target.
 */
export const BUTTON =
  'inline-flex min-h-11 items-center gap-2 border border-border bg-surface px-3 py-1.5 text-sm font-bold uppercase tracking-wide text-text shadow-sm transition-colors hover:bg-surface-2 disabled:cursor-progress disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:min-h-0'

/**
 * The one main action of a form (e.g. the pick'em's Submit): filled FFU red, the same box as
 * BUTTON. Written out rather than layered on BUTTON, since two background utilities on one
 * element resolve by stylesheet order, not by which class comes last.
 */
export const PRIMARY_BUTTON =
  'inline-flex min-h-11 items-center gap-2 border border-accent bg-accent px-3 py-1.5 text-sm font-bold uppercase tracking-wide text-accent-fg shadow-sm transition-colors hover:bg-accent-hover disabled:cursor-progress disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 md:min-h-0'
