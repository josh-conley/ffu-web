import type { Draft, DraftPick } from '@/empire/data/types'
import { draftBoard, draftPositions, shortPlayerName } from './draftBoard'

const player = (name: string, position = 'RB', nflTeam: string | null = 'CHI') => ({ id: name, name, position, nflTeam })
const pick = (overall: number, round: number, pickInRound: number, rosterId: number, originalRosterId: number, position = 'RB'): DraftPick => ({
  overall,
  round,
  pickInRound,
  rosterId,
  originalRosterId,
  player: player(`Player ${overall}`, position),
})

// A 3-team snake: slots belong to rosters 7, 2, 5. Round 2 runs back. Roster 5's round-2 pick
// (the first of round 2) was traded to roster 2.
const draft: Draft = {
  id: 'd',
  year: '2019',
  kind: 'startup',
  format: 'snake',
  rounds: 2,
  startTime: null,
  complete: true,
  teams: [7, 2, 5].map((rosterId) => ({ rosterId, managerId: null })),
  picks: [pick(1, 1, 1, 7, 7, 'QB'), pick(2, 1, 2, 2, 2), pick(3, 1, 3, 5, 5, 'WR'), pick(4, 2, 1, 2, 5), pick(5, 2, 2, 2, 2, 'TE'), pick(6, 2, 3, 7, 7)],
}

describe('draftBoard', () => {
  const board = draftBoard(draft)

  it('has a column per slot in draft order and a row per round', () => {
    expect(board.columns).toEqual([7, 2, 5])
    expect(board.rounds).toEqual([1, 2])
  })

  it("puts each pick under the slot it was due to, even when traded or in a snake's return round", () => {
    expect(board.pickAt(1, 0)?.overall).toBe(1)
    expect(board.pickAt(2, 2)?.overall).toBe(4)
    expect(board.pickAt(2, 2)?.rosterId).toBe(2)
    expect(board.pickAt(2, 0)?.overall).toBe(6)
    expect(board.pickAt(3, 0)).toBeUndefined()
  })
})

describe('board labels', () => {
  it('shortens names for a cell', () => {
    expect(shortPlayerName(player('Christian McCaffrey'))).toBe('C. McCaffrey')
    expect(shortPlayerName(player('Odell Beckham Jr'))).toBe('O. Beckham Jr')
    expect(shortPlayerName(player('Chiefs', 'DEF', 'KC'))).toBe('KC')
  })

  it('lists the positions drafted in the usual order', () => {
    expect(draftPositions(draft)).toEqual(['QB', 'RB', 'WR', 'TE'])
  })
})
