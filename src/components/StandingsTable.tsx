import { FaTrophy } from 'react-icons/fa'
import type { SeasonData } from '@/data'
import { formatPoints, ordinal, recordLabel } from '@/lib/format'
import { standings, teamLabel, type StandingsOrder } from '@/selectors'
import { ManagerLink } from './ManagerLink'

const TH = 'px-3 py-2 text-left text-xs font-bold uppercase tracking-wide'
const TD = 'px-3 py-2 whitespace-nowrap'
const NUM = `${TD} text-right font-mono tabular-nums`

/**
 * A season's table. W-L is Sleeper's own, median games included; with the median game on, the
 * table also splits it into the head-to-head half and the median half (derived from the games).
 * Tables stay tables on a phone: the box scrolls sideways.
 */
export function StandingsTable({ season, order, compact = false }: { season: SeasonData; order: StandingsOrder; compact?: boolean }) {
  const rows = standings(season, order)
  const divisions = new Map(season.divisions.map((d) => [d.id, d.name]))
  const showSplit = season.medianGame && !compact
  return (
    <div className="overflow-x-auto border border-border bg-surface shadow-sm">
      <table className="min-w-full text-sm">
        <thead className="bg-accent text-accent-fg">
          <tr>
            <th className={`${TH} text-right`}>#</th>
            <th className={TH}>Team</th>
            {!compact && <th className={TH}>Manager</th>}
            <th className={`${TH} text-right`}>W-L</th>
            {showSplit && <th className={`${TH} text-right`}>H2H</th>}
            {showSplit && <th className={`${TH} text-right`}>Median</th>}
            <th className={`${TH} text-right`}>PF</th>
            {!compact && <th className={`${TH} text-right`}>PA</th>}
            {!compact && divisions.size > 0 && <th className={TH}>Division</th>}
            <th className={TH}>Finish</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((r, i) => (
            <tr key={r.team.rosterId} className={r.playoffs ? '' : 'bg-surface-2/40'}>
              <td className={`${TD} text-right font-mono text-muted`}>{i + 1}</td>
              <td className={`${TD} max-w-[16rem] truncate font-semibold`}>{teamLabel(season.year, r.team)}</td>
              {!compact && (
                <td className={TD}>
                  <ManagerLink managerId={r.team.managerId} team={r.team} />
                </td>
              )}
              <td className={NUM}>{recordLabel(r.team.record)}</td>
              {showSplit && <td className={`${NUM} text-muted`}>{recordLabel(r.results.h2h)}</td>}
              {showSplit && <td className={`${NUM} text-muted`}>{recordLabel(r.results.median)}</td>}
              <td className={NUM}>{formatPoints(r.team.pointsFor)}</td>
              {!compact && <td className={`${NUM} text-muted`}>{formatPoints(r.team.pointsAgainst)}</td>}
              {!compact && divisions.size > 0 && <td className={`${TD} text-muted`}>{r.team.division ? divisions.get(r.team.division) : '—'}</td>}
              <td className={TD}>
                <Finish place={r.place} playoffs={r.playoffs} champion={r.champion} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Finish({ place, playoffs, champion }: { place: number | null; playoffs: boolean; champion: boolean }) {
  if (champion)
    return (
      <span className="inline-flex items-center gap-1.5 font-bold text-notable">
        <FaTrophy aria-hidden /> Champion
      </span>
    )
  if (place !== null) return <span className={playoffs ? 'font-semibold' : 'text-muted'}>{ordinal(place)}</span>
  return playoffs ? <span className="text-xs font-semibold uppercase text-positive">Playoffs</span> : <span className="text-muted">—</span>
}
