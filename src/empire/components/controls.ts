// Shared control styles (one home each): square corners, 44px tap targets on phones, tokens for
// light and dark. The same family as ffu-web's controls.ts.

/**
 * A native <select>. 44px tap target on a phone, denser from md up. Capped at its container's width:
 * a select is as wide as its longest option, and "Team (username)" options outgrow a phone.
 */
export const SELECT =
  'min-w-0 max-w-full min-h-11 border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:min-h-0'

const SEG_BASE =
  'inline-flex min-h-11 items-center border px-3 py-1.5 text-sm font-bold uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:min-h-0'

/** A segmented toggle: filled accent when picked, bordered either way so nothing shifts. */
export function segButton(active: boolean): string {
  return active ? `${SEG_BASE} border-accent bg-accent text-accent-fg` : `${SEG_BASE} border-border bg-surface text-muted hover:bg-surface-2 hover:text-text`
}

/** An in-text link. */
export const LINK = 'font-medium text-accent-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'

/** A page's title. */
export const H1 = 'text-2xl font-extrabold uppercase tracking-tight sm:text-3xl'

/** A section heading within a page. */
export const H2 = 'text-sm font-bold uppercase tracking-wide text-muted'

/** A standalone action ("Show more"): bordered like a select, so it doesn't read as a selected state. */
export const BUTTON =
  'inline-flex min-h-11 items-center gap-2 border border-border bg-surface px-3 py-1.5 text-sm font-bold uppercase tracking-wide text-text shadow-sm transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:min-h-0'
