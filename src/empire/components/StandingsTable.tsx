import type { SeasonData } from '@/empire/data'
import { formatPoints, recordLabel } from '@/empire/lib/format'
import { standings, type StandingsOrder } from '@/empire/selectors'
import { Finish } from './Finish'
import { useReigningChampion } from '@/empire/hooks/useReigningChampion'
import { ReigningMark } from './ReigningMark'
import { TeamName } from './TeamName'

const TH = 'px-3 py-2 text-left text-xs font-bold uppercase tracking-wide'
const TD = 'px-3 py-2 whitespace-nowrap'
const NUM = `${TD} text-right font-mono tabular-nums`

/**
 * A season's full table. W-L is Sleeper's own, median games included; with the median game on,
 * it's also split into the head-to-head half and the median half (derived from the games). Tables
 * stay tables on a phone: the box scrolls sideways. (The home page has its own, CompactStandings.)
 */
export function StandingsTable({ season, order }: { season: SeasonData; order: StandingsOrder }) {
  const rows = standings(season, order)
  const reigning = useReigningChampion(season)
  const divisions = new Map(season.divisions.map((d) => [d.id, d.name]))
  return (
    <div className="overflow-x-auto border border-border bg-surface shadow-sm">
      <table className="min-w-full text-sm">
        <thead className="bg-accent text-accent-fg">
          <tr>
            <th className={`${TH} text-right`}>#</th>
            <th className={`${TH} text-right`}>Seed</th>
            <th className={TH}>Team</th>
            <th className={`${TH} text-right`}>W-L</th>
            {season.medianGame && <th className={`${TH} text-right`}>H2H</th>}
            {season.medianGame && <th className={`${TH} text-right`}>Median</th>}
            <th className={`${TH} text-right`}>PF</th>
            <th className={`${TH} text-right`}>PA</th>
            {divisions.size > 0 && <th className={TH}>Division</th>}
            <th className={TH}>Finish</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((r, i) => (
            <tr key={r.team.rosterId} className={r.playoffs ? '' : 'bg-surface-2/40'}>
              <td className={`${TD} text-right font-mono text-muted`}>{i + 1}</td>
              <td className={`${TD} text-right font-mono`}>{r.seed}</td>
              <td className={TD}>
                <TeamName season={season} team={r.team} />
                {r.team.rosterId === reigning && <ReigningMark year={season.year} />}
              </td>
              <td className={NUM}>{recordLabel(r.team.record)}</td>
              {season.medianGame && <td className={`${NUM} text-muted`}>{recordLabel(r.results.h2h)}</td>}
              {season.medianGame && <td className={`${NUM} text-muted`}>{recordLabel(r.results.median)}</td>}
              <td className={NUM}>{formatPoints(r.team.pointsFor)}</td>
              <td className={`${NUM} text-muted`}>{formatPoints(r.team.pointsAgainst)}</td>
              {divisions.size > 0 && <td className={`${TD} text-muted`}>{r.team.division ? divisions.get(r.team.division) : '—'}</td>}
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
