import { Link } from 'react-router-dom'
import type { PlayerMap, SeasonData } from '@/data'
import { LINK } from '../controls'
import { rosterName, type TransactionEntry } from '@/selectors'
import { PlayerTag } from './PlayerTag'

/** A commissioner's batch, one line per player moved, behind a disclosure: some run to dozens. */
export function CommissionerMoves({ season, entry, players, secondChance }: { season: SeasonData; entry: TransactionEntry; players: PlayerMap; secondChance: boolean }) {
  const moves = entry.transactions.flatMap((t) => t.players)
  return (
    <div className="space-y-1">
      {secondChance && (
        <p className="text-sm">
          The {season.year} second-chance draft, applied in Sleeper.{' '}
          <Link className={LINK} to={`/drafts?year=${season.year}&draft=second-chance`}>
            See the draft →
          </Link>
        </p>
      )}
    <details className="text-sm">
      <summary className="cursor-pointer">
        {moves.length} player {moves.length === 1 ? 'move' : 'moves'} involving {entry.rosterIds.map((r) => rosterName(season, r)).join(', ')}
      </summary>
      <ul className="mt-2 space-y-1 pl-4">
        {moves.map((m, i) => (
          <li key={`${m.playerId}-${i}`} className="flex flex-wrap items-center gap-x-2">
            <PlayerTag playerId={m.playerId} players={players} />
            <span className="text-xs text-muted">
              {m.from === null ? 'signed' : rosterName(season, m.from)} → {m.to === null ? 'released' : rosterName(season, m.to)}
            </span>
          </li>
        ))}
      </ul>
    </details>
    </div>
  )
}
