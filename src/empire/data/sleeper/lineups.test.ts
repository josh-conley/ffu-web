import { matchup } from '@/empire/test/sleeperFixtures'
import { normalizeLineups } from './lineups'

describe('normalizeLineups', () => {
  it('lines up starters slot by slot, empty slots included, and the rest as bench', () => {
    const week = [
      matchup(2, 1, 30, { starters: ['a', '0'], starters_points: [30, 0], players: ['a', 'b', 'c'], players_points: { a: 30, b: 4.5, c: 0 } }),
      matchup(1, 1, 10, { starters: ['d'], starters_points: [10], players: ['d'], players_points: { d: 10 } }),
    ]
    const { weeks } = normalizeLineups('2024', [[], week], 1)
    expect(weeks).toHaveLength(1)
    expect(weeks[0]!.teams.map((t) => t.rosterId)).toEqual([1, 2])
    expect(weeks[0]!.teams[1]).toEqual({
      rosterId: 2,
      starters: [
        { playerId: 'a', points: 30 },
        { playerId: null, points: 0 },
      ],
      bench: [
        { playerId: 'b', points: 4.5 },
        { playerId: 'c', points: 0 },
      ],
    })
  })

  it('keeps teams with no game that week, and skips weeks with nothing at all', () => {
    const bye = matchup(3, null, 0, { starters: [], players: ['x'], players_points: { x: 2 } })
    const { weeks } = normalizeLineups('2024', [[], [], [bye]], 2)
    expect(weeks.map((w) => w.week)).toEqual([2])
    expect(weeks[0]!.teams[0]!.bench).toEqual([{ playerId: 'x', points: 2 }])
  })
})
