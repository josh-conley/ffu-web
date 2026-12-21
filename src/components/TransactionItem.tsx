import type { PickMove, PlayerMap, SeasonData } from '@/data'
import { formatDate } from '@/lib/format'
import { TRANSACTION_TYPE_LABEL, type PickValue, type TransactionEntry } from '@/selectors'
import { CommissionerMoves } from './transactions/CommissionerMoves'
import { MoveItem } from './transactions/MoveItem'
import { TradeItem } from './transactions/TradeItem'

const TYPE_TONE: Record<string, string> = { trade: 'bg-accent text-accent-fg', commissioner: 'bg-notable-bg text-notable' }

function Body({ season, entry, players, valueOf }: { season: SeasonData; entry: TransactionEntry; players: PlayerMap; valueOf?: (p: PickMove) => PickValue }) {
  const t = entry.transactions[0]!
  if (entry.type === 'commissioner') return <CommissionerMoves season={season} entry={entry} players={players} />
  if (entry.type === 'trade') return <TradeItem season={season} trade={t} players={players} valueOf={valueOf} />
  return <MoveItem season={season} move={t} players={players} />
}

/** One entry of the log: its type and date, then what moved. */
export function TransactionItem({ season, entry, players, valueOf }: { season: SeasonData; entry: TransactionEntry; players: PlayerMap; valueOf?: (p: PickMove) => PickValue }) {
  return (
    <li className="flex flex-col gap-2 px-3 py-3 sm:flex-row sm:gap-4">
      <div className="flex shrink-0 items-center gap-2 sm:w-36 sm:flex-col sm:items-start sm:gap-1">
        <span className={`px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${TYPE_TONE[entry.type] ?? 'bg-surface-2 text-muted'}`}>{TRANSACTION_TYPE_LABEL[entry.type]}</span>
        <span className="text-xs text-muted">
          {formatDate(entry.created)} · Wk {entry.week}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <Body season={season} entry={entry} players={players} valueOf={valueOf} />
      </div>
    </li>
  )
}
