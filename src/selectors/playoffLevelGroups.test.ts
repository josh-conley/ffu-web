import { describe, expect, it } from 'vitest'
import { playoffSeeding } from './playoffSeeding'
import { fourWay } from '@/test/playoffTies'
import type { SeedingResult, SeedingTeam } from './playoffTiebreak'

const game = (winner: string, loser: string, w = 100, l = 90): SeedingResult => ({ memberIds: [winner, loser], winnerId: winner, scores: [w, l] })
const times = (n: number, result: SeedingResult): SeedingResult[] => Array.from({ length: n }, () => result)

describe('level groups', () => {
  const rows = playoffSeeding(fourWay.teams, fourWay.results, fourWay.field)
  const byId = new Map(rows.map((r) => [r.memberId, r]))

  it('gives every team on a shared record the whole group, in seed order', () => {
    expect(rows.map((r) => r.memberId)).toEqual(['W1', 'W2', 'J', 'H', 'M', 'R'])
    const group = byId.get('R')!.level!
    expect(group.record).toEqual({ wins: 3, losses: 3, ties: 0 })
    expect(group.teams.map((t) => [t.memberId, t.seed, t.divisionWinner])).toEqual([
      ['J', 3, true], ['H', 4, false], ['M', 5, false], ['R', 6, false],
    ])
    // Record against the rest of the group: J beat M, R and H.
    expect(group.teams[0]!.headToHead).toEqual({ wins: 3, losses: 0, ties: 0 })
    // The same group for each of them.
    for (const id of ['J', 'H', 'M']) expect(byId.get(id)!.level).toBe(group)
  })

  it('lists every step that ordered the group, not just the last pair', () => {
    const steps = byId.get('M')!.level!.steps
    expect(steps.map((s) => [s.stage, s.level, s.carried])).toEqual([
      [{ kind: 'divisionTitle', divisionId: 3 }, ['J', 'M', 'R'], false],
      [{ kind: 'wildCard', n: 1 }, ['H', 'M'], false],
      [{ kind: 'seed', n: 3 }, ['J', 'H'], false],
    ])
    expect(steps[0]!.tie.teams.map((t) => [t.memberId, t.step])).toEqual([['J', 'h2h'], ['M', 'h2h'], ['R', 'h2h']])
  })

  it('leaves a team alone on its record without a group', () => {
    expect(byId.get('W1')!.level).toBeUndefined()
  })

  it('marks a step that kept an earlier order rather than breaking a new tie', () => {
    // A, C and D (one per division) all 3-3 in a circle: points for orders them A, D, C for the
    // wild cards. When A and D are seeded against each other, that order holds.
    const teams: SeedingTeam[] = [
      { memberId: 'W1', divisionId: 1 }, { memberId: 'A', divisionId: 1 },
      { memberId: 'W2', divisionId: 2 }, { memberId: 'C', divisionId: 2 },
      { memberId: 'W3', divisionId: 3 }, { memberId: 'D', divisionId: 3 },
    ]
    const results = [
      ...times(6, game('W1', 'X')),
      ...times(6, game('W2', 'X')),
      ...times(5, game('W3', 'X')), game('X', 'W3'),
      game('A', 'C'), game('C', 'D'), game('D', 'A'),
      game('A', 'X', 300), game('A', 'X', 300), game('X', 'A'), game('X', 'A'),
      game('D', 'X', 200), game('D', 'X', 200), game('X', 'D'), game('X', 'D'),
      game('C', 'X'), game('C', 'X'), game('X', 'C'), game('X', 'C'),
    ]
    const steps = playoffSeeding(teams, results, { teams: 5, byes: 2, divisionWinnerSeeds: 2 }).find((r) => r.memberId === 'A')!.level!.steps
    expect(steps.map((s) => [s.stage.kind, s.level, s.carried])).toEqual([
      ['wildCard', ['A', 'D', 'C'], false],
      ['wildCard', ['D', 'C'], true],
      ['seed', ['A', 'D'], true],
    ])
  })
})
