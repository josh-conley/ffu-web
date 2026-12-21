import { FaTrophy } from 'react-icons/fa'
import type { SeasonData } from '@/data'
import { Link } from 'react-router-dom'
import { championOf, rosterName, runnerUpOf, teamOf } from '@/selectors'

/** Every season's champion and the team it beat in the final, newest first. Each champion links to its manager's page. */
export function Champions({ seasons }: { seasons: readonly SeasonData[] }) {
  const decided = [...seasons].filter((s) => championOf(s) !== null).sort((a, b) => b.year.localeCompare(a.year))
  return (
    <ol className="divide-y divide-border border border-border bg-surface shadow-sm">
      {decided.map((s) => {
        const champion = teamOf(s, championOf(s)!)
        const runnerUp = runnerUpOf(s)
        return (
          <li key={s.year} className="flex items-center gap-4 px-3 py-2.5">
            <span className="w-12 shrink-0 font-mono font-bold">{s.year}</span>
            <FaTrophy aria-hidden className="shrink-0 text-notable" />
            <span className="min-w-0 flex-1 truncate">
              {champion.managerId ? (
                <Link to={`/members/${champion.managerId}`} className="font-semibold hover:text-accent-text hover:underline">
                  {rosterName(s, champion.rosterId)}
                </Link>
              ) : (
                <span className="font-semibold">{rosterName(s, champion.rosterId)}</span>
              )}
              {runnerUp !== null && <span className="ml-2 text-sm text-muted">def. {rosterName(s, runnerUp)}</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
