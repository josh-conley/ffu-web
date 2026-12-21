import type { SeasonData, SecondChanceDraft } from '@/data'
import { teamOf } from '@/selectors'
import { PosBadge } from '../PosBadge'
import { TeamName } from '../TeamName'

// The same table as a Sleeper draft's list (DraftTable), less what the sheets don't have: the pick
// within the round and overall, and the NFL team at the time.
const TH = 'px-3 py-2 text-left text-xs font-bold uppercase tracking-wide'
const TD = 'px-3 py-2 whitespace-nowrap'

/** A second-chance draft round by round, each team's selection in turn. */
export function SecondChanceList({ season, draft }: { season: SeasonData; draft: SecondChanceDraft }) {
  const order = new Map(draft.teams.map((r, i) => [r, i]))
  const rows = [...draft.selections].sort((a, b) => a.round - b.round || (order.get(a.rosterId) ?? 0) - (order.get(b.rosterId) ?? 0))
  return (
    <div className="overflow-x-auto border border-border bg-surface shadow-sm">
      <table className="min-w-full text-sm">
        <thead className="bg-accent text-accent-fg">
          <tr>
            <th className={TH}>Round</th>
            <th className={TH}>Player</th>
            <th className={TH}>Pos</th>
            <th className={TH}>Team</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((s) => (
            <tr key={`${s.round}-${s.rosterId}`} className={s.round % 2 === 0 ? 'bg-surface-2/40' : ''}>
              <td className={`${TD} font-mono tabular-nums`}>{s.round}</td>
              <td className={`${TD} font-semibold`}>{s.name}</td>
              <td className={TD}>
                <PosBadge pos={s.kind === 'pick' ? 'PICK' : (s.position ?? '?')} />
              </td>
              <td className={TD}>
                <TeamName season={season} team={teamOf(season, s.rosterId)} bold={false} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
