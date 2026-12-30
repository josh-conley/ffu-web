import { nameForYear } from '@/config'
import type { MilestoneInYear } from '@/selectors'
import { MILESTONE_FORMAT, MILESTONE_META } from '../milestones'
import { TeamLink } from '../TeamLink'

/** Every career milestone passed during the season, one row per member/category/threshold. */
export function MilestonesAwards({ milestones, year }: { milestones: readonly MilestoneInYear[]; year: string }) {
  if (milestones.length === 0) {
    return <p className="text-sm text-muted">No career milestones were reached in {year}.</p>
  }
  return (
    <ul className="grid gap-px border border-border bg-border sm:grid-cols-2">
      {milestones.map((item) => {
        const meta = MILESTONE_META[item.category]
        return (
          <li key={`${item.memberId}|${item.category}|${item.milestone}`} className="flex min-w-0 items-center gap-2 bg-surface px-3 py-2">
            <TeamLink
              ffuId={item.memberId}
              logoSize={24}
              className="flex-1 gap-2"
              detail={<span className="truncate text-[11px] leading-tight text-muted">{meta.label}</span>}
            >
              <span className="truncate text-sm font-bold leading-tight">{nameForYear(item.memberId, year) ?? item.memberId}</span>
            </TeamLink>
            <span className="shrink-0 font-mono text-base font-bold tabular-nums text-notable">
              {MILESTONE_FORMAT[item.category](item.milestone)}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
