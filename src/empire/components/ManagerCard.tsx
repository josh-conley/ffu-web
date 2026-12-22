import { FaTrophy } from 'react-icons/fa'
import { useAllSeasons } from '@/empire/hooks/useData'
import { formatPoints, ordinal, recordLabel, yearRuns } from '@/empire/lib/format'
import { managerCareers, type ManagerCareer } from '@/empire/selectors'

const LABEL = 'text-[11px] font-bold uppercase tracking-wide text-muted'

/** Every name they've given a team, with when. */
function TeamNames({ career }: { career: ManagerCareer }) {
  if (career.teamNames.length === 0) return null
  return (
    <div>
      <p className={LABEL}>Team names</p>
      <ul>
        {career.teamNames.map((t) => (
          <li key={t.name}>
            {t.name} <span className="font-mono text-xs text-muted">{yearRuns(t.years)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The teams they've run, by what each is called now; left out when it would only repeat the one team name. */
function TeamsRun({ career }: { career: ManagerCareer }) {
  const [only] = career.teams
  if (career.teams.length === 1 && career.teamNames.length === 1 && only?.name === career.teamNames[0]?.name) return null
  return (
    <div>
      <p className={LABEL}>{career.teams.length === 1 ? 'Team (as named now)' : 'Teams (as named now)'}</p>
      <p>
        {career.teams.map((t, i) => (
          <span key={t.rosterId}>
            {i > 0 && ' · '}
            {t.name} <span className="font-mono text-xs text-muted">{yearRuns(t.years)}</span>
          </span>
        ))}
      </p>
    </div>
  )
}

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
      <TeamNames career={career} />
      <TeamsRun career={career} />
    </div>
  )
}
