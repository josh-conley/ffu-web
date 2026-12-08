import { describe, expect, it } from 'vitest'
import { breaksDivisionOrder, settleTies } from './playoffDivisionOrder'
import type { Ranked, Tie } from './playoffTiebreak'

const record = { wins: 7, losses: 7, ties: 0 }

/** `ids` as one tie, in the order the all-at-once comparison gave them: [id, division, points for]. */
function tied(ids: [string, number, number][]): Ranked[] {
  const tie: Tie = { step: 'h2h', record, teams: ids.map(([memberId]) => ({ memberId, step: 'h2h', headToHead: record, pointsFor: 0 })) }
  return ids.map(([memberId, divisionId, pointsFor]) => ({ line: { memberId, divisionId, ...record, pointsFor, winPct: 0.5 }, tie }))
}
const order = (ranked: Ranked[]) => ranked.map((r) => r.line.memberId)

describe('settleTies', () => {
  // The 2026 Masters six-way 7-7: all at once FFU, ElG, Sha, HHM, Odin, Bucky. West's order is
  // FFU, Odin, HHM; North's Bucky, Sha. Sha is ahead of Bucky: circular, so points for decides.
  const masters = tied([
    ['FFU', 1, 1675.25], ['ElG', 2, 1497.8], ['Sha', 3, 1570.2], ['HHM', 1, 1642.5], ['Odin', 1, 1541.1], ['Bucky', 3, 1586.65],
  ])
  const rank = new Map([['FFU', 2], ['Odin', 3], ['HHM', 4], ['ElG', 2], ['Bucky', 2], ['Sha', 3]])

  it('spots a comparison that contradicts a division', () => {
    expect(breaksDivisionOrder(masters, rank)).toBe(true)
    expect(breaksDivisionOrder(masters.filter((r) => ['FFU', 'ElG', 'Bucky'].includes(r.line.memberId)), rank)).toBe(false)
  })

  it('sends the whole circular group to points for', () => {
    const { list, circular } = settleTies(masters, rank, new Set())
    expect(order(list)).toEqual(['FFU', 'HHM', 'Bucky', 'Sha', 'Odin', 'ElG'])
    expect(circular.get(masters[0]!.tie!.teams)?.lifted).toEqual(new Set())
  })

  it('keeps a division winner above its division mates, whatever their points', () => {
    // The 2026 Premier four-way: Jacamart won Gold but has the fewest points of the four.
    const premier = tied([['J', 3, 1535.8], ['R', 3, 1680.9], ['M', 3, 1552.45], ['H', 1, 1553.7]])
    const ranks = new Map([['J', 1], ['M', 2], ['R', 3], ['H', 2]])
    const { list, circular } = settleTies(premier, ranks, new Set(['J']))
    expect(order(list)).toEqual(['J', 'R', 'H', 'M'])
    expect(circular.get(premier[0]!.tie!.teams)?.lifted).toEqual(new Set(['J']))
  })

  it('leaves a tie that agrees with every division as compared', () => {
    const fine = tied([['A', 1, 100], ['C', 2, 300], ['B', 1, 200]])
    const { list, circular } = settleTies(fine, new Map([['A', 2], ['B', 3], ['C', 2]]), new Set())
    expect(order(list)).toEqual(['A', 'C', 'B'])
    expect(circular.size).toBe(0)
  })
})
