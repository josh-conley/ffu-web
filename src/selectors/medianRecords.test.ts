import { describe, expect, it } from 'vitest'
import type { Game } from '@/data'
import { median, medianGameRecords, medianRecords } from './medianRecords'

function game(week: number, a: [string, number], b: [string, number], isPlayoff = false): Game {
  return {
    week,
    isPlayoff,
    participants: [
      { memberId: a[0], score: a[1] },
      { memberId: b[0], score: b[1] },
    ],
  } as Game
}

describe('median', () => {
  it('takes the middle value, or the mean of the middle two', () => {
    expect(median([3, 1, 2])).toBe(2)
    expect(median([4, 1, 3, 2])).toBe(2.5)
  })
})

describe('medianGameRecords', () => {
  it('gives the top half a win and the bottom half a loss each week, ignoring playoffs', () => {
    const games = [
      game(1, ['a', 120], ['b', 90]),
      game(1, ['c', 110], ['d', 100]),
      game(2, ['a', 80], ['c', 130]),
      game(2, ['b', 100], ['d', 95]),
      game(15, ['a', 200], ['b', 1], true),
    ]
    const r = medianGameRecords({ games })
    expect(r.get('a')).toEqual({ wins: 1, losses: 1, ties: 0 })
    expect(r.get('b')).toEqual({ wins: 1, losses: 1, ties: 0 })
    expect(r.get('c')).toEqual({ wins: 2, losses: 0, ties: 0 })
    expect(r.get('d')).toEqual({ wins: 0, losses: 2, ties: 0 })
  })

  it('scores a tie for a team exactly on the median', () => {
    const r = medianGameRecords({ games: [game(1, ['a', 100], ['b', 50]), game(1, ['c', 75], ['d', 75])] })
    expect(r.get('c')).toEqual({ wins: 0, losses: 0, ties: 1 })
  })
})

describe('medianRecords', () => {
  it('adds the median game to the real record and re-ranks on the combined', () => {
    // d goes 2-0 while scoring under the median both weeks; c loses twice while scoring over it.
    const games = [
      game(1, ['a', 120], ['c', 110]),
      game(1, ['d', 70], ['b', 60]),
      game(2, ['c', 130], ['b', 140]),
      game(2, ['d', 80], ['a', 75]),
    ]
    const rows = medianRecords({ games })
    const byId = new Map(rows.map((r) => [r.memberId, r]))
    expect(byId.get('c')!.actual).toEqual({ wins: 0, losses: 2, ties: 0 })
    expect(byId.get('c')!.vsMedian).toEqual({ wins: 2, losses: 0, ties: 0 })
    expect(byId.get('d')!.combined).toEqual({ wins: 2, losses: 2, ties: 0 })
    // All four finish 2-2, so points for decides it.
    expect(rows.map((r) => r.memberId)).toEqual(['c', 'b', 'a', 'd'])
    expect(byId.get('c')).toMatchObject({ rank: 1, actualRank: 4 })
    expect(byId.get('d')).toMatchObject({ rank: 4, actualRank: 1 })
  })
})
