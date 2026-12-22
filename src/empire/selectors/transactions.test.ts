import type { Transaction } from '@/empire/data/types'
import { pickLabel } from './drafts'
import { appliesSecondChance, transactionEntries } from './transactions'
import { benchByPoints, lineupPlayerIds } from './boxScore'

const tx = (id: string, type: Transaction['type'], created: number, rosterIds: number[], week = 1): Transaction => ({
  id,
  type,
  week,
  created,
  rosterIds,
  players: [],
  picks: [],
  faab: [],
  waiverBid: null,
})

const DAY = 24 * 60 * 60 * 1000
const noon = new Date(2023, 2, 5, 12).getTime()

describe('transactionEntries', () => {
  it("folds a commissioner's moves on the same day into one entry", () => {
    const entries = transactionEntries([tx('c3', 'commissioner', noon + 60_000, [8]), tx('c2', 'commissioner', noon + 30_000, [3, 11]), tx('c1', 'commissioner', noon, [3])])
    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({ id: 'c3', created: noon, rosterIds: [3, 8, 11] })
    expect(entries[0]!.transactions.map((t) => t.id)).toEqual(['c3', 'c2', 'c1'])
  })

  it('keeps other types, other days and other weeks apart', () => {
    const entries = transactionEntries([
      tx('c4', 'commissioner', noon + DAY, [1]),
      tx('c3', 'commissioner', noon, [1]),
      tx('t1', 'trade', noon, [1, 2]),
      tx('c2', 'commissioner', noon, [1]),
      tx('c1', 'commissioner', noon, [1], 2),
    ])
    expect(entries.map((e) => e.id)).toEqual(['c4', 'c3', 't1', 'c2', 'c1'])
  })
})

describe('pickLabel', () => {
  it('writes round.pick with the pick padded', () => {
    expect(pickLabel({ round: 1, pickInRound: 4 })).toBe('1.04')
    expect(pickLabel({ round: 12, pickInRound: 11 })).toBe('12.11')
  })
})

describe('box score helpers', () => {
  const lineup = { rosterId: 1, starters: [{ playerId: 'a', points: 3 }, { playerId: null, points: 0 }], bench: [{ playerId: 'c', points: 1 }, { playerId: 'b', points: 9 }, { playerId: 'd', points: 1 }] }

  it('sorts the bench by points, ties by id', () => {
    expect(benchByPoints(lineup).map((p) => p.playerId)).toEqual(['b', 'c', 'd'])
  })

  it('lists the player ids, skipping empty slots', () => {
    expect(lineupPlayerIds([lineup, lineup])).toEqual(['a', 'c', 'b', 'd'])
  })
})

describe('appliesSecondChance', () => {
  it('matches commissioner moves within a few days of the day the draft was applied', () => {
    const [batch] = transactionEntries([tx('c', 'commissioner', noon, [3])])
    expect(appliesSecondChance(batch!, '2023-03-05')).toBe(true)
    expect(appliesSecondChance(batch!, '2023-03-04')).toBe(true)
    expect(appliesSecondChance(batch!, '2023-03-06')).toBe(false)
    expect(appliesSecondChance(batch!, '2023-02-20')).toBe(false)
    expect(appliesSecondChance(batch!, null)).toBe(false)
    const [trade] = transactionEntries([tx('t', 'trade', noon, [3, 4])])
    expect(appliesSecondChance(trade!, '2023-03-05')).toBe(false)
  })
})
