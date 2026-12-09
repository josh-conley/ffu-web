import { describe, expect, it } from 'vitest'
import { protectDivisionWinners } from './playoffDivisionOrder'
import type { Ranked } from './playoffTiebreak'

const record = { wins: 7, losses: 7, ties: 0 }
const ranked = (ids: [string, number][]): Ranked[] => ids.map(([memberId, divisionId]) => ({ line: { memberId, divisionId, ...record, pointsFor: 0, winPct: 0.5 } }))
const order = (list: Ranked[]) => list.map((r) => r.line.memberId)

describe('protectDivisionWinners', () => {
  it('moves a division winner up above the division mates ranked ahead of it, nobody else', () => {
    // The comparison had R and M (Gold) ahead of Gold's winner J; HCAG (Diamond) keeps its place.
    const { list, lifted } = protectDivisionWinners(ranked([['R', 3], ['H', 1], ['M', 3], ['J', 3]]), new Set(['J']))
    expect(order(list)).toEqual(['J', 'R', 'H', 'M'])
    expect(lifted).toEqual(new Set(['J']))
  })

  it('leaves a winner already above its division mates where it is', () => {
    const { list, lifted } = protectDivisionWinners(ranked([['H', 1], ['J', 3], ['M', 3]]), new Set(['J']))
    expect(order(list)).toEqual(['H', 'J', 'M'])
    expect(lifted.size).toBe(0)
  })
})
