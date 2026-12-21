import { yearRuns, yearSpan } from '@/lib/format'
import type { TeamLineage } from '@/selectors'
import { ManagerLink } from './ManagerLink'

/**
 * Each team, by its name now, and the managers who have run it in turn (a team keeps its players
 * from season to season while managers come and go). Beside each manager, any other names the
 * team had under them, with when, so the line also tells the team's names.
 */
export function Lineage({ lineages }: { lineages: TeamLineage[] }) {
  return (
    <ol className="divide-y divide-border border border-border bg-surface shadow-sm">
      {lineages.map((l) => (
        <li key={l.rosterId} className="flex flex-col gap-1 px-3 py-2.5 sm:flex-row sm:items-baseline sm:gap-4">
          <span className="font-semibold sm:w-56 sm:shrink-0">{l.name}</span>
          <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
            {l.tenures.map((t, i) => (
              <span key={`${t.firstYear}-${t.managerId}`} className="inline-flex flex-wrap items-baseline gap-x-1.5">
                {i > 0 && (
                  <span aria-hidden className="text-muted">
                    →
                  </span>
                )}
                <ManagerLink managerId={t.managerId} />
                <span className="font-mono text-xs text-muted">{yearSpan(t.firstYear, t.lastYear)}</span>
                {t.teamNames
                  .filter((n) => n.name !== l.name)
                  .map((n) => (
                    <span key={n.name} className="text-xs italic text-muted">
                      as {n.name} {yearRuns(n.years)}
                    </span>
                  ))}
              </span>
            ))}
          </span>
        </li>
      ))}
    </ol>
  )
}
