import type { SeasonData } from '@/empire/data'
import { formatPoints, recordLabel } from '@/empire/lib/format'
import { standings } from '@/empire/selectors'
import { Finish } from './Finish'
import { useReigningChampion } from '@/empire/hooks/useReigningChampion'
import { ReigningMark } from './ReigningMark'
import { TeamName } from './TeamName'

const TH = 'px-1.5 py-2 text-left text-[11px] font-bold uppercase tracking-wide sm:px-3'
const TD = 'truncate whitespace-nowrap px-1.5 py-2 text-xs sm:px-3 sm:text-sm'
const NUM = `${TD} text-right font-mono tabular-nums`

/**
 * The home page's standings: by seed, just W-L, points and finish, sized to the screen (a fixed
 * layout whose Team column truncates) because the home page never scrolls sideways (as on ffu-web).
 */
export function CompactStandings({ season }: { season: SeasonData }) {
  const reigning = useReigningChampion(season)
  return (
    <div className="overflow-hidden border border-border bg-surface shadow-sm">
      <table className="w-full table-fixed">
        <colgroup>
          <col className="w-7 sm:w-10" />
          <col />
          <col className="w-14 sm:w-20" />
          <col className="w-[4.5rem] sm:w-28" />
          <col className="w-[4.75rem] sm:w-28" />
        </colgroup>
        <thead className="bg-accent text-accent-fg">
          <tr>
            <th className={`${TH} text-right`}>#</th>
            <th className={TH}>Team</th>
            <th className={`${TH} text-right`}>W-L</th>
            <th className={`${TH} text-right`}>PF</th>
            <th className={TH}>Finish</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {standings(season, 'record').map((r) => (
            <tr key={r.team.rosterId} className={r.playoffs ? '' : 'bg-surface-2/40'}>
              <td className={`${TD} text-right font-mono text-muted`}>{r.seed}</td>
              <td className={TD}>
                <TeamName season={season} team={r.team} />
                {r.team.rosterId === reigning && <ReigningMark year={season.year} />}
              </td>
              <td className={NUM}>{recordLabel(r.team.record)}</td>
              <td className={NUM}>{formatPoints(r.team.pointsFor)}</td>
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
