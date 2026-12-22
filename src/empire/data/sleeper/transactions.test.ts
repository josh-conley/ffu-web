import { rawTransaction } from '@/empire/test/sleeperFixtures'
import { normalizeTransactions } from './transactions'

describe('normalizeTransactions', () => {
  it('keeps completed moves only, once each, newest first', () => {
    const { transactions } = normalizeTransactions('2024', [
      rawTransaction({ transaction_id: 'a', created: 1 }),
      rawTransaction({ transaction_id: 'b', created: 3, status: 'failed' }),
      rawTransaction({ transaction_id: 'c', created: 2 }),
      rawTransaction({ transaction_id: 'a', created: 1 }),
    ])
    expect(transactions.map((t) => t.id)).toEqual(['c', 'a'])
  })

  it('merges adds and drops into moves between rosters', () => {
    const [t] = normalizeTransactions('2024', [
      rawTransaction({ type: 'trade', roster_ids: [2, 1], adds: { '10': 1, '20': 2, '30': 2 }, drops: { '10': 2, '20': 1, '40': 1 } }),
    ]).transactions
    expect(t!.rosterIds).toEqual([1, 2])
    expect(t!.players).toEqual([
      { playerId: '10', from: 2, to: 1 },
      { playerId: '20', from: 1, to: 2 },
      { playerId: '30', from: null, to: 2 },
      { playerId: '40', from: 1, to: null },
    ])
  })

  it('carries traded picks, FAAB and the winning waiver bid', () => {
    const { transactions } = normalizeTransactions('2024', [
      rawTransaction({
        transaction_id: 'trade',
        type: 'trade',
        created: 2,
        draft_picks: [{ season: '2025', round: 1, roster_id: 3, owner_id: 2, previous_owner_id: 1 }],
        waiver_budget: [{ sender: 1, receiver: 2, amount: 15 }],
      }),
      rawTransaction({ transaction_id: 'claim', type: 'waiver', created: 1, settings: { waiver_bid: 7 } }),
    ])
    expect(transactions[0]).toMatchObject({ picks: [{ season: '2025', round: 1, originalRosterId: 3, from: 1, to: 2 }], faab: [{ from: 1, to: 2, amount: 15 }], waiverBid: null })
    expect(transactions[1]!.waiverBid).toBe(7)
  })

  it('rejects a transaction type it does not know', () => {
    expect(() => normalizeTransactions('2024', [rawTransaction({ type: 'mystery' })])).toThrow('unknown type "mystery"')
  })
})
