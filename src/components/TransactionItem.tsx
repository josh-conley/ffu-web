import type { PickMove, PlayerMap, SeasonData, Transaction } from '@/data'
import { formatDate } from '@/lib/format'
import { TRANSACTION_TYPE_LABEL, teamName, teamOf, type TransactionEntry } from '@/selectors'

const name = (season: SeasonData, rosterId: number) => (season.teams.some((t) => t.rosterId === rosterId) ? teamName(teamOf(season, rosterId)) : `Roster ${rosterId}`)
const player = (players: PlayerMap, id: string) => players[id]?.name ?? `Player ${id}`

function pickText(season: SeasonData, p: PickMove): string {
  const own = p.originalRosterId === p.from ? '' : ` (${name(season, p.originalRosterId)}'s)`
  return `${p.season} round ${p.round} pick${own}`
}

/** What one team got and gave up in a transaction. */
function TeamSide({ season, t, rosterId, players }: { season: SeasonData; t: Transaction; rosterId: number; players: PlayerMap }) {
  const gets = [
    ...t.players.filter((m) => m.to === rosterId).map((m) => player(players, m.playerId) + (t.waiverBid !== null && t.waiverBid > 0 ? ` ($${t.waiverBid})` : '')),
    ...t.picks.filter((p) => p.to === rosterId).map((p) => pickText(season, p)),
    ...t.faab.filter((f) => f.to === rosterId).map((f) => `$${f.amount} FAAB`),
  ]
  const drops = t.type === 'trade' ? [] : t.players.filter((m) => m.from === rosterId && m.to === null).map((m) => player(players, m.playerId))
  return (
    <div className="text-sm">
      <span className="font-semibold">{name(season, rosterId)}</span>
      {gets.length > 0 && (
        <span>
          {' '}
          <span className="text-positive">{t.type === 'trade' ? 'gets' : 'adds'}</span> {gets.join(', ')}
        </span>
      )}
      {drops.length > 0 && (
        <span>
          {gets.length > 0 ? ';' : ''} <span className="text-negative">drops</span> {drops.join(', ')}
        </span>
      )}
    </div>
  )
}

/** A commissioner's batch, one line per player moved, behind a disclosure: some run to dozens. */
function CommissionerMoves({ season, entry, players }: { season: SeasonData; entry: TransactionEntry; players: PlayerMap }) {
  const moves = entry.transactions.flatMap((t) => t.players)
  return (
    <details className="text-sm">
      <summary className="cursor-pointer">
        {moves.length} player {moves.length === 1 ? 'move' : 'moves'} involving {entry.rosterIds.map((r) => name(season, r)).join(', ')}
      </summary>
      <ul className="mt-2 space-y-0.5 pl-4">
        {moves.map((m, i) => (
          <li key={`${m.playerId}-${i}`}>
            {player(players, m.playerId)}:{' '}
            <span className="text-muted">
              {m.from === null ? 'signed' : name(season, m.from)} → {m.to === null ? 'released' : name(season, m.to)}
            </span>
          </li>
        ))}
      </ul>
    </details>
  )
}

const TYPE_TONE: Record<string, string> = { trade: 'bg-accent text-accent-fg', commissioner: 'bg-notable-bg text-notable' }

export function TransactionItem({ season, entry, players }: { season: SeasonData; entry: TransactionEntry; players: PlayerMap }) {
  const t = entry.transactions[0]!
  return (
    <li className="flex flex-col gap-2 px-3 py-3 sm:flex-row sm:gap-4">
      <div className="flex shrink-0 items-center gap-2 sm:w-44 sm:flex-col sm:items-start sm:gap-1">
        <span className={`px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${TYPE_TONE[entry.type] ?? 'bg-surface-2 text-muted'}`}>{TRANSACTION_TYPE_LABEL[entry.type]}</span>
        <span className="text-xs text-muted">
          {formatDate(entry.created)} · Wk {entry.week}
        </span>
      </div>
      <div className="min-w-0 space-y-1">
        {entry.type === 'commissioner' ? (
          <CommissionerMoves season={season} entry={entry} players={players} />
        ) : (
          t.rosterIds.map((r) => <TeamSide key={r} season={season} t={t} rosterId={r} players={players} />)
        )}
      </div>
    </li>
  )
}
