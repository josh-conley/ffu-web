import type { PickMove, SeasonData } from '@/empire/data'
import { ordinal } from '@/empire/lib/format'
import { pickLabel, rosterName, type PickValue } from '@/empire/selectors'
import { PosBadge } from '@/empire/components/PosBadge'

/** What a pick became: "1.04 · Ashton Jeanty", or the slot it holds before its draft. */
function Value({ value }: { value: PickValue | undefined }) {
  if (!value || value.kind === 'future') return null
  if (value.kind === 'slotted') return <span className="text-xs text-muted">→ will be {pickLabel(value)}</span>
  const { pick } = value
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-xs">
      <span className="text-muted">→</span>
      <span className="font-mono font-semibold">{pickLabel(pick)}</span>
      <PosBadge pos={pick.player.position} />
      <span className="truncate">{pick.player.name}</span>
    </span>
  )
}

/**
 * A traded pick: its draft and round, whose it originally was when that isn't the team sending it
 * (a pick keeps its original team's slot whoever holds it), and what it became.
 */
export function PickTag({ season, pick, value }: { season: SeasonData; pick: PickMove; value: PickValue | undefined }) {
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
      <span className="inline-block min-w-8 bg-surface-2 px-1.5 py-0.5 text-center text-[11px] font-semibold text-muted">PICK</span>
      <span className="font-medium">
        {pick.season} {ordinal(pick.round)} round
      </span>
      {pick.originalRosterId !== pick.from && <span className="text-xs text-muted">({rosterName(season, pick.originalRosterId)}&apos;s)</span>}
      <Value value={value} />
    </span>
  )
}
