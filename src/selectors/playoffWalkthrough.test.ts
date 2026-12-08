import { describe, expect, it } from 'vitest'
import { playoffSeeding, seedingWalkthrough } from './playoffSeeding'
import type { SeedingResult, SeedingTeam } from './playoffTiebreak'

// The working kept alongside the seeds: it must tell the same story the seeds do.

const game = (winner: string, loser: string, w = 100, l = 90): SeedingResult => ({ memberIds: [winner, loser], winnerId: winner, scores: [w, l] })
const times = (n: number, result: SeedingResult): SeedingResult[] => Array.from({ length: n }, () => result)
const ids = (place: readonly { line: { memberId: string } }[]) => place.map((r) => r.line.memberId)

// Three divisions. 1: W1, A, B. 2: W2, C. 3: W3, D. Field of 4, two byes.
const teams: SeedingTeam[] = [
  { memberId: 'W1', divisionId: 1 },
  { memberId: 'A', divisionId: 1 },
  { memberId: 'B', divisionId: 1 },
  { memberId: 'W2', divisionId: 2 },
  { memberId: 'C', divisionId: 2 },
  { memberId: 'W3', divisionId: 3 },
  { memberId: 'D', divisionId: 3 },
]
const field = { teams: 4, byes: 2, divisionWinnerSeeds: 2 }

describe('seedingWalkthrough', () => {
  it('is undefined for a league without divisions', () => {
    expect(seedingWalkthrough([{ memberId: 'A' }, { memberId: 'B' }], [game('A', 'B')])).toBeUndefined()
  })

  it('walks the steps in the order that produced the seeds', () => {
    // A and C level at 4-2 for the one wild card. C beat A, but A's rival B (also 4-2) beat C; A beat B.
    const results = [
      ...times(6, game('W1', 'X')),
      ...times(6, game('W2', 'X')),
      ...times(5, game('W3', 'X')),
      game('A', 'B'), game('C', 'A'), game('B', 'C'), game('A', 'X'), game('A', 'X'), game('X', 'A'), game('A', 'X'),
      game('B', 'X'), game('B', 'X'), game('B', 'X'), game('X', 'B'),
      game('C', 'X'), game('C', 'X'), game('X', 'C'), game('C', 'X'),
    ]
    const walk = seedingWalkthrough(teams, results, field)!
    const seeds = playoffSeeding(teams, results, field).map((r) => r.memberId)
    expect(walk.divisions.map((d) => d.order.map((l) => l.memberId))).toEqual([['W1', 'A', 'B'], ['W2', 'C'], ['W3', 'D']])
    // Division 1's rivals were level, and head to head put A first.
    expect(walk.divisions[0]!.ties.map((t) => t.teams.map((m) => [m.memberId, m.step]))).toEqual([[['A', 'h2h'], ['B', 'h2h']]])
    expect(ids(walk.winners)).toEqual(['W1', 'W2', 'W3'])
    expect(walk.wildCards.spots).toBe(1)
    // The one wild card: A (division 1's best remaining) against C; C won it head to head.
    expect(ids(walk.wildCards.places[0]!)).toEqual(['C', 'A', 'D'])
    expect(walk.wildCards.places[0]![0]!.tie?.step).toBe('h2h')
    expect(walk.seeding.firstSeed).toBe(3)
    expect(walk.seeding.places.map((p) => p[0]!.line.memberId)).toEqual(seeds.slice(2, 4))
  })

  it('marks a tie whose order was kept from an earlier one', () => {
    // A, C and D all 3-3 in a circle; points for orders them A, D, C. A and D are seeded next to
    // each other with the race's order, though D beat A.
    const results = [
      ...times(6, game('W1', 'X')),
      ...times(6, game('W2', 'X')),
      ...times(5, game('W3', 'X')), game('X', 'W3'),
      game('A', 'C'), game('C', 'D'), game('D', 'A'),
      game('A', 'X', 300), game('A', 'X', 300), game('X', 'A'), game('X', 'A'),
      game('D', 'X', 200), game('D', 'X', 200), game('X', 'D'), game('X', 'D'),
      game('C', 'X'), game('C', 'X'), game('X', 'C'), game('X', 'C'),
    ]
    const without = teams.filter((t) => t.memberId !== 'B')
    const walk = seedingWalkthrough(without, results, { ...field, teams: 5 })!
    const race = walk.wildCards.places
    expect(race[0]![0]).toMatchObject({ line: { memberId: 'A' }, tie: { step: 'points' } })
    expect(race[0]![0]!.carried).toBeUndefined()
    // For the next place D and C are still level from that same tie: its order holds.
    expect(race[1]![0]).toMatchObject({ line: { memberId: 'D' }, carried: true })
    // Seeding A against D (the place after W3's) keeps that order too.
    const seedA = walk.seeding.places.find((p) => p[0]!.line.memberId === 'A')!
    expect(ids(seedA)).toEqual(['A', 'D'])
    expect(seedA[0]!.carried).toBe(true)
  })
})
