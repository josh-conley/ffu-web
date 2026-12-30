import { FaArrowDown, FaArrowUp } from 'react-icons/fa6'
import type { LeagueFinal } from '@/selectors'
import { TeamCell } from '../TeamCell'
import { LEAGUE_STYLES } from '../leagues'
import { formatPoints, ordinal, recordLabel } from '../format'

const TH = 'px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted'
const TD = 'whitespace-nowrap px-3 py-2 tabular-nums'

function Movement({ promoted, relegated }: { promoted: boolean; relegated: boolean }) {
  if (!promoted && !relegated) return <span className="text-muted">—</span>
  const up = promoted
  const Icon = up ? FaArrowUp : FaArrowDown
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide ${up ? 'text-positive' : 'text-negative'}`}>
      <Icon size={10} aria-hidden />
      {up ? 'Promoted' : 'Relegated'}
    </span>
  )
}

function LeagueFinalTable({ league, year }: { league: LeagueFinal; year: string }) {
  const style = LEAGUE_STYLES[league.tier]
  return (
    <section className="overflow-hidden border border-border bg-surface shadow-sm">
      <h3 className={`px-3 py-2 text-sm font-bold uppercase tracking-wide ${style.solidHeader}`}>
        {style.label} Final Standings
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[27rem] text-sm">
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className={TH}>Place</th>
              <th scope="col" className={TH}>Team</th>
              <th scope="col" className={`${TH} text-right`}>Record</th>
              <th scope="col" className={`${TH} text-right`}>PF</th>
              <th scope="col" className={`${TH} text-right`}>PA</th>
              <th scope="col" className={TH}>Move</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {league.standings.map((row) => (
              <tr key={row.team.memberId} className="hover:bg-surface-2">
                <td className={`${TD} text-muted`}>{row.team.placementName ?? ordinal(row.rank)}</td>
                <td className="px-3 py-2">
                  <TeamCell ffuId={row.team.memberId} year={year} />
                </td>
                <td className={`${TD} text-right`}>{recordLabel(row.team.record)}</td>
                <td className={`${TD} text-right`}>{formatPoints(row.team.points.for)}</td>
                <td className={`${TD} text-right`}>{formatPoints(row.team.points.against)}</td>
                <td className={TD}>
                  <Movement promoted={row.team.promoted} relegated={row.team.relegated} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

/** Every league's final table for the season, with who went up and who went down. */
export function FinalStandingsCards({ leagues, year }: { leagues: readonly LeagueFinal[]; year: string }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
      {leagues.map((league) => (
        <LeagueFinalTable key={league.tier} league={league} year={year} />
      ))}
    </div>
  )
}
