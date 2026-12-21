import { Link } from 'react-router-dom'
import { FaTrophy } from 'react-icons/fa'
import { formatPoints, ordinal, recordLabel } from '@/lib/format'
import { seasonTeamName, type ManagerSeason } from '@/selectors'
import type { ManagerSource } from '@/data'

const TH = 'px-3 py-2 text-left text-xs font-bold uppercase tracking-wide'
const TD = 'px-3 py-2 whitespace-nowrap'
const NUM = `${TD} text-right font-mono tabular-nums`

/** Why a season's manager is known when Sleeper doesn't list them (see ManagerSource). */
const INFERRED: Partial<Record<ManagerSource, string>> = {
  moves: "Sleeper no longer lists an owner for this team; it's who made the team's moves that season.",
  draft: "Sleeper no longer lists an owner for this team; it's who made most of its draft picks.",
}

function Finish({ s }: { s: ManagerSeason }) {
  if (s.champion)
    return (
      <span className="inline-flex items-center gap-1.5 font-bold text-notable">
        <FaTrophy aria-hidden /> Champion
      </span>
    )
  if (s.place !== null) return <span className={s.playoffs ? 'font-semibold' : ''}>{ordinal(s.place)}</span>
  return <span className="text-muted">{s.season.status === 'complete' ? '—' : 'In progress'}</span>
}

/** A manager's seasons, newest first, each linking to that season's standings. */
export function MemberSeasons({ seasons }: { seasons: ManagerSeason[] }) {
  const showSplit = seasons.some((s) => s.season.medianGame)
  return (
    <div className="overflow-x-auto border border-border bg-surface shadow-sm">
      <table className="min-w-full text-sm">
        <thead className="bg-accent text-accent-fg">
          <tr>
            <th className={TH}>Season</th>
            <th className={TH}>Team name</th>
            <th className={`${TH} text-right`}>W-L</th>
            {showSplit && <th className={`${TH} text-right`}>H2H</th>}
            {showSplit && <th className={`${TH} text-right`}>Median</th>}
            <th className={`${TH} text-right`}>PF</th>
            <th className={`${TH} text-right`}>PA</th>
            <th className={TH}>Finish</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {[...seasons].reverse().map((s) => {
            const note = INFERRED[s.team.managerSource]
            return (
              <tr key={s.year}>
                <td className={TD}>
                  <Link to={`/standings?year=${s.year}`} className="font-mono font-semibold hover:text-accent-text hover:underline">
                    {s.year}
                  </Link>
                </td>
                <td className={TD}>
                  {seasonTeamName(s.year, s.team) ?? <span className="text-muted">—</span>}
                  <span className="ml-2 text-xs text-muted">Franchise {s.team.rosterId}</span>
                  {note && (
                    <span title={note} className="ml-1 cursor-help text-xs text-muted">
                      (inferred)
                    </span>
                  )}
                </td>
                <td className={NUM}>{recordLabel(s.team.record)}</td>
                {showSplit && <td className={`${NUM} text-muted`}>{recordLabel(s.h2h)}</td>}
                {showSplit && <td className={`${NUM} text-muted`}>{recordLabel(s.median)}</td>}
                <td className={NUM}>{formatPoints(s.team.pointsFor)}</td>
                <td className={`${NUM} text-muted`}>{formatPoints(s.team.pointsAgainst)}</td>
                <td className={TD}>
                  <Finish s={s} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
