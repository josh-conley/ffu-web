import type { SeasonData } from '@/data'
import { yearSpan } from '@/lib/format'
import { teamName, teamOf, type FranchiseLineage } from '@/selectors'
import { ManagerLink } from './TeamLabel'

/**
 * Each franchise (a roster slot, which keeps its players from season to season) and the managers
 * who have run it in turn. Named for what it's called now.
 */
export function Lineage({ lineages, latest }: { lineages: FranchiseLineage[]; latest: SeasonData }) {
  return (
    <ol className="divide-y divide-border border border-border bg-surface shadow-sm">
      {lineages.map((l) => (
        <li key={l.rosterId} className="flex flex-col gap-1 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-4">
          <span className="font-semibold sm:w-56 sm:shrink-0">
            <span className="mr-2 font-mono text-xs text-muted">#{l.rosterId}</span>
            {teamName(teamOf(latest, l.rosterId))}
          </span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            {l.tenures.map((t, i) => (
              <span key={`${t.firstYear}-${t.managerId}`} className="inline-flex items-center gap-1.5">
                {i > 0 && <span aria-hidden className="text-muted">→</span>}
                <ManagerLink managerId={t.managerId} />
                <span className="font-mono text-xs text-muted">{yearSpan(t.firstYear, t.lastYear)}</span>
              </span>
            ))}
          </span>
        </li>
      ))}
    </ol>
  )
}
