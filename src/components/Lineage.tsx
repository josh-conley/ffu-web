import { yearSpan } from '@/lib/format'
import type { FranchiseLineage } from '@/selectors'
import { ManagerLink } from './ManagerLink'

/**
 * Each franchise (a roster slot, which keeps its players from season to season) and the managers
 * who have run it in turn.
 */
export function Lineage({ lineages }: { lineages: FranchiseLineage[] }) {
  return (
    <ol className="divide-y divide-border border border-border bg-surface shadow-sm">
      {lineages.map((l) => (
        <li key={l.rosterId} className="flex flex-col gap-1 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-4">
          <span className="text-xs font-bold uppercase tracking-wide text-muted sm:w-24 sm:shrink-0">Franchise {l.rosterId}</span>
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
