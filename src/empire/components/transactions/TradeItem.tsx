import type { PickMove, PlayerMap, SeasonData, Transaction } from '@/empire/data'
import { teamOf, type PickValue } from '@/empire/selectors'
import { TeamName } from '@/empire/components/TeamName'
import { PickTag } from './PickTag'
import { PlayerTag } from './PlayerTag'

/** One team's side of a trade: everything it received, one line each. */
function Side({ season, trade, rosterId, players, valueOf }: { season: SeasonData; trade: Transaction; rosterId: number; players: PlayerMap; valueOf?: (p: PickMove) => PickValue }) {
  const playersIn = trade.players.filter((m) => m.to === rosterId)
  const picksIn = trade.picks.filter((p) => p.to === rosterId)
  const faabIn = trade.faab.filter((f) => f.to === rosterId)
  const nothing = playersIn.length + picksIn.length + faabIn.length === 0
  return (
    <div className="min-w-0 border-l-2 border-accent pl-3">
      <p className="mb-1.5 text-sm">
        <TeamName season={season} team={teamOf(season, rosterId)} /> <span className="text-xs text-muted">receives</span>
      </p>
      <ul className="space-y-1 text-sm">
        {playersIn.map((m) => (
          <li key={m.playerId}>
            <PlayerTag playerId={m.playerId} players={players} />
          </li>
        ))}
        {picksIn.map((p) => (
          <li key={`${p.season}-${p.round}-${p.originalRosterId}`}>
            <PickTag season={season} pick={p} value={valueOf?.(p)} />
          </li>
        ))}
        {faabIn.map((f, i) => (
          <li key={i} className="font-mono text-xs">
            ${f.amount} FAAB
          </li>
        ))}
        {nothing && <li className="text-xs italic text-muted">Nothing</li>}
      </ul>
    </div>
  )
}

/** A trade, laid out side by side (stacked on a phone): what each team received. */
export function TradeItem({ season, trade, players, valueOf }: { season: SeasonData; trade: Transaction; players: PlayerMap; valueOf?: (p: PickMove) => PickValue }) {
  return (
    <div className={`grid gap-4 ${trade.rosterIds.length > 2 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
      {trade.rosterIds.map((r) => (
        <Side key={r} season={season} trade={trade} rosterId={r} players={players} valueOf={valueOf} />
      ))}
    </div>
  )
}
