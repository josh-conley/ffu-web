import type { Tier } from '@/config'
import { LeagueBadge } from './LeagueBadge'

/**
 * When a game happened: year · tier · round-or-week. One home for the "2024 [Premier] Wk 6" label
 * shared by every view that points at a single game (Records, Lineal Championship). No tier for a
 * Cup game between two leagues: it belongs to neither.
 */
export function GameWhen({ year, tier, week, round }: { year: string; tier?: Tier | undefined; week: number; round?: string | undefined }) {
  return (
    <span className="flex items-center gap-2 whitespace-nowrap text-muted">
      <span className="tabular-nums">{year}</span>
      {tier && <LeagueBadge tier={tier} />}
      <span>{round ?? `Wk ${week}`}</span>
    </span>
  )
}
