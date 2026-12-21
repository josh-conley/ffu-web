import { FaTrophy } from 'react-icons/fa'
import type { SeasonData } from '@/data'
import { championOf, rosterName, runnerUpOf, teamOf } from '@/selectors'
import { ManagerLink } from './ManagerLink'

/** Every season's champion and the manager they beat in the final, newest first. */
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
              <ManagerLink managerId={champion.managerId} team={champion} />
              {runnerUp !== null && <span className="ml-2 text-sm text-muted">def. {rosterName(s, runnerUp)}</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
