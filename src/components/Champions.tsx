import { FaTrophy } from 'react-icons/fa'
import type { SeasonData } from '@/data'
import { championOf, runnerUpOf, teamOf } from '@/selectors'
import { TeamLabel } from './TeamLabel'

/** Every season's champion and runner-up, newest first. */
export function Champions({ seasons }: { seasons: readonly SeasonData[] }) {
  const decided = [...seasons].filter((s) => championOf(s) !== null).sort((a, b) => b.year.localeCompare(a.year))
  return (
    <ol className="divide-y divide-border border border-border bg-surface shadow-sm">
      {decided.map((s) => {
        const runnerUp = runnerUpOf(s)
        return (
          <li key={s.year} className="flex items-center gap-4 px-3 py-2.5">
            <span className="w-12 shrink-0 font-mono font-bold">{s.year}</span>
            <FaTrophy aria-hidden className="shrink-0 text-notable" />
            <span className="min-w-0 flex-1">
              <TeamLabel team={teamOf(s, championOf(s)!)} />
            </span>
            {runnerUp !== null && (
              <span className="hidden min-w-0 flex-1 text-sm text-muted sm:block">
                <span className="mr-1 text-xs uppercase">def.</span>
                {teamOf(s, runnerUp).teamName ?? ''}
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}
