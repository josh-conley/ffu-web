import type { BracketMatch } from '@/empire/data/types'
import { bracketTree } from './bracketTree'

const m = (round: number, match: number, place: number | null, sources: BracketMatch['sources'] = [null, null]): BracketMatch => ({ round, match, rosterIds: [null, null], sources, winner: null, loser: null, place })
const w = (match: number) => ({ match, outcome: 'winner' as const })
const l = (match: number) => ({ match, outcome: 'loser' as const })

describe('bracketTree', () => {
  it('splits a 6-team bracket into the path to the final and the placement games', () => {
    // As Sleeper numbers it: the semifinal fed by match 2 is match 3 here, so it must sit second.
    const tree = bracketTree([m(1, 1, null), m(1, 2, null), m(2, 3, null, [null, w(2)]), m(2, 4, null, [null, w(1)]), m(2, 5, 5, [l(1), l(2)]), m(3, 6, 1, [w(3), w(4)]), m(3, 7, 3, [l(3), l(4)])])
    expect(tree.rounds.map((r) => r.map((x) => x.match))).toEqual([[1, 2], [4, 3], [6]])
    // In the order they're played: 5th place (round 2) before 3rd (round 3).
    expect(tree.placement.map((x) => x.match)).toEqual([5, 7])
    expect(tree.standardShape).toBe(true)
  })

  it('knows a shape it cannot draw with connectors', () => {
    expect(bracketTree([m(1, 1, 1)]).standardShape).toBe(false)
  })
})
