import type { Transaction, TransactionType } from '@/data/types'

/**
 * A row of the transaction log: one transaction, or a commissioner's batch. A commissioner often
 * edits rosters one player at a time (the second-chance drafts were applied as dozens of moves in
 * an evening), and those read as one event, so commissioner moves on the same day on the same
 * league week are folded together.
 */
export interface TransactionEntry {
  id: string
  type: TransactionType
  week: number
  /** The earliest of its transactions. */
  created: number
  rosterIds: number[]
  transactions: Transaction[]
}

const dayOf = (epochMs: number) => new Date(epochMs).toDateString()

/** Transactions (newest first) as log entries, commissioner batches folded. */
export function transactionEntries(transactions: readonly Transaction[]): TransactionEntry[] {
  const entries: TransactionEntry[] = []
  for (const t of transactions) {
    const prev = entries.at(-1)
    if (prev && t.type === 'commissioner' && prev.type === 'commissioner' && prev.week === t.week && dayOf(prev.created) === dayOf(t.created)) {
      prev.transactions.push(t)
      prev.created = Math.min(prev.created, t.created)
      prev.rosterIds = [...new Set([...prev.rosterIds, ...t.rosterIds])].sort((a, b) => a - b)
      continue
    }
    entries.push({ id: t.id, type: t.type, week: t.week, created: t.created, rosterIds: [...t.rosterIds], transactions: [t] })
  }
  return entries
}

export const TRANSACTION_TYPE_LABEL: Record<TransactionType, string> = {
  trade: 'Trade',
  waiver: 'Waiver claim',
  free_agent: 'Free agent',
  commissioner: 'Commissioner',
}
