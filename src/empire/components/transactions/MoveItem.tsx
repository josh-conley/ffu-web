import type { PlayerMap, SeasonData, Transaction } from '@/empire/data'
import { teamOf } from '@/empire/selectors'
import { TeamName } from '@/empire/components/TeamName'
import { PlayerTag } from './PlayerTag'

/** A waiver claim or free-agent move: the team, then each player added (+) and dropped (−). */
export function MoveItem({ season, move, players }: { season: SeasonData; move: Transaction; players: PlayerMap }) {
  const rosterId = move.rosterIds[0]!
  const added = move.players.filter((m) => m.to === rosterId)
  const dropped = move.players.filter((m) => m.from === rosterId && m.to === null)
  return (
    <div className="space-y-1 text-sm">
      <p>
        <TeamName season={season} team={teamOf(season, rosterId)} />
        {move.waiverBid !== null && move.waiverBid > 0 && <span className="ml-2 font-mono text-xs text-muted">${move.waiverBid} bid</span>}
      </p>
      <ul className="space-y-1">
        {added.map((m) => (
          <li key={m.playerId} className="flex items-center gap-2">
            <span aria-label="added" className="w-3 font-bold text-positive">+</span>
            <PlayerTag playerId={m.playerId} players={players} />
          </li>
        ))}
        {dropped.map((m) => (
          <li key={m.playerId} className="flex items-center gap-2">
            <span aria-label="dropped" className="w-3 font-bold text-negative">−</span>
            <PlayerTag playerId={m.playerId} players={players} />
          </li>
        ))}
      </ul>
    </div>
  )
}
