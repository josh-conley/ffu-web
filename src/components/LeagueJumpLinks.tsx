import type { Tier } from '@/config'
import { LEAGUE_STYLES } from './leagues'

/**
 * Jump links to each league's block on a page that stacks them. On a phone the three stack, and
 * National starts a couple of screens down; these are anchors, not a filter, so every league stays
 * on the page. The text uses the tier's readable foreground, not its solid color (Premier gold fails
 * contrast as text). `wideToo`: keep them from `lg` up, for a page that stacks the leagues at every
 * width (the live week puts them side by side there, so it hides them).
 */
export function LeagueJumpLinks({ tiers, anchor, wideToo = false }: { tiers: Tier[]; anchor: (tier: Tier) => string; wideToo?: boolean }) {
  return (
    <nav aria-label="Jump to league" className={`flex flex-wrap gap-x-2 text-sm font-semibold ${wideToo ? '' : 'lg:hidden'}`}>
      {tiers.map((tier, i) => (
        <span key={tier} className="flex items-center gap-2">
          {i > 0 && <span aria-hidden className="text-muted">·</span>}
          <a href={`#${anchor(tier)}`} className={`${LEAGUE_STYLES[tier].readableText} underline-offset-2 hover:underline`}>
            {LEAGUE_STYLES[tier].label}
          </a>
        </span>
      ))}
    </nav>
  )
}
