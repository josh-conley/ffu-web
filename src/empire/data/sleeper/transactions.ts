import type { PlayerMove, SeasonTransactions, Transaction, TransactionType } from '@/empire/data/types'
import type { RawTransaction } from './raw'

const TYPES: readonly TransactionType[] = ['trade', 'waiver', 'free_agent', 'commissioner']

function transactionType(raw: RawTransaction): TransactionType {
  const type = TYPES.find((t) => t === raw.type)
  if (!type) throw new Error(`transaction ${raw.transaction_id}: unknown type "${raw.type}"`)
  return type
}

/** Sleeper lists adds and drops separately; a player in both moved from one roster to another. */
function playerMoves(raw: RawTransaction): PlayerMove[] {
  const ids = new Set([...Object.keys(raw.adds ?? {}), ...Object.keys(raw.drops ?? {})])
  return [...ids].sort().map((playerId) => ({ playerId, from: raw.drops?.[playerId] ?? null, to: raw.adds?.[playerId] ?? null }))
}

function normalizeTransaction(raw: RawTransaction): Transaction {
  const type = transactionType(raw)
  return {
    id: raw.transaction_id,
    type,
    week: raw.leg,
    created: raw.created,
    rosterIds: [...raw.roster_ids].sort((a, b) => a - b),
    players: playerMoves(raw),
    picks: (raw.draft_picks ?? []).map((p) => ({ season: p.season, round: p.round, originalRosterId: p.roster_id, from: p.previous_owner_id, to: p.owner_id })),
    faab: (raw.waiver_budget ?? []).map((b) => ({ from: b.sender, to: b.receiver, amount: b.amount })),
    waiverBid: type === 'waiver' ? (raw.settings?.waiver_bid ?? null) : null,
  }
}

/** A season's completed transactions, newest first. Failed waiver claims never happened, so they go. */
export function normalizeTransactions(year: string, raw: readonly RawTransaction[]): SeasonTransactions {
  const seen = new Set<string>()
  const transactions = raw
    .filter((t) => t.status === 'complete' && !seen.has(t.transaction_id) && seen.add(t.transaction_id))
    .map(normalizeTransaction)
    .sort((a, b) => b.created - a.created)
  return { schemaVersion: 1, year, transactions }
}
