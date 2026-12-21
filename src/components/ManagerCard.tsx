import { FaTrophy } from 'react-icons/fa'
import { useAllSeasons } from '@/hooks/useData'
import { formatPoints, ordinal, recordLabel, yearRuns } from '@/lib/format'
import { managerCareers } from '@/selectors'

/** The facts in a manager's hover card: who they are in the league, at a glance. */
export function ManagerCard({ managerId }: { managerId: string }) {
  const all = useAllSeasons()
  const career = all.data && managerCareers(all.data).find((c) => c.managerId === managerId)
  if (!career) return <p className="text-muted">{all.error ? "Couldn't load their history." : 'Loading…'}</p>
  const years = career.seasons.map((s) => s.year)
  return (
    <div className="space-y-2">
      <p>
        <span className="font-bold">{career.name}</span>
        {career.sleeperName !== career.name && <span className="ml-1.5 text-muted">{career.sleeperName}</span>}
      </p>
      <p className="text-muted">
        {yearRuns(years)} · {career.seasons.length} {career.seasons.length === 1 ? 'season' : 'seasons'} · {career.active ? 'current member' : 'former member'}
      </p>
      <p>
        <span className="font-mono">{recordLabel(career.record)}</span> · {career.playoffApps} playoff {career.playoffApps === 1 ? 'trip' : 'trips'}
        {career.bestFinish !== null && ` · best ${ordinal(career.bestFinish)}`} · {formatPoints(career.pointsFor / career.seasons.length)} PF/season
      </p>
      {career.titles > 0 && (
        <p className="flex items-center gap-1.5 font-semibold text-notable">
          <FaTrophy aria-hidden /> {career.titles === 1 ? 'Champion' : `${career.titles}× champion`} ({career.seasons.filter((s) => s.champion).map((s) => s.year).join(', ')})
        </p>
      )}
      {career.teamNames.length > 0 && (
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-muted">Team names</p>
          <ul>
            {career.teamNames.map((t) => (
              <li key={t.name}>
                {t.name} <span className="font-mono text-xs text-muted">{yearRuns(t.years)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-muted">Franchise {career.rosterIds.join(', ')}</p>
    </div>
  )
}
