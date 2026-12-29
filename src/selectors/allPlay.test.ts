import type { SeasonData, SeasonTeam, TeamRecord } from '@/data'
import { allPlayGrid } from './allPlay'

const g = (week: number, x: [string, number], y: [string, number], isPlayoff = false) => ({
  week,
  isPlayoff,
  participants: [
    { memberId: x[0], score: x[1] },
    { memberId: y[0], score: y[1] },
  ],
})

const record: TeamRecord = { wins: 0, losses: 0, ties: 0 }

const team = (memberId: string): SeasonTeam => ({
  memberId,
  record,
  points: { for: 0, against: 0 },
  promoted: false,
  relegated: false,
})

const season = (
  tier: SeasonData['tier'],
  year: string,
  memberIds: string[],
  games: SeasonData['games'],
): SeasonData => ({
  schemaVersion: 1,
  tier,
  year,
  era: 'sleeper',
  platformLeagueId: 'x',
  teams: memberIds.map(team),
  games,
})

// 2025 Premier: a, b, c, d every week; 2026 Masters: a, b, e, f every week. A playoff week is
// present to prove it is ignored. e/f never overlap c/d, so that pair has no shared weeks.
const seasons = [
  season('PREMIER', '2025', ['a', 'b', 'c', 'd'], [
    g(1, ['a', 100], ['c', 90]),
    g(1, ['b', 120], ['d', 100]),
    g(2, ['a', 80], ['d', 95]),
    g(2, ['b', 110], ['c', 100]),
  ]),
  season('MASTERS', '2026', ['a', 'b', 'e', 'f'], [
    g(1, ['a', 130], ['b', 120]),
    g(1, ['e', 100], ['f', 110]),
    g(2, ['a', 90], ['e', 100]),
    g(2, ['b', 80], ['f', 70]),
    g(15, ['a', 150], ['b', 10], true),
  ]),
]

describe('allPlayGrid', () => {
  it('lists every team in scope alphabetically and counts the weeks compared', () => {
    const grid = allPlayGrid(seasons)
    expect(grid.teams).toEqual(['a', 'b', 'c', 'd', 'e', 'f'])
    expect(grid.weeks).toBe(4)
    expect(grid.records.get('a')!.has('a')).toBe(false)
  })

  it('compares each pair week by week, both sides symmetric, ties included', () => {
    const grid = allPlayGrid(seasons)
    // 2025: a lost both weeks to b; 2026: a won both weeks against b. Playoff ignored.
    expect(grid.records.get('a')!.get('b')).toEqual({ wins: 2, losses: 2, ties: 0 })
    expect(grid.records.get('b')!.get('a')).toEqual({ wins: 2, losses: 2, ties: 0 })
    // 2025: a tied d in week 1 (100–100) and lost in week 2.
    expect(grid.records.get('a')!.get('d')).toEqual({ wins: 0, losses: 1, ties: 1 })
    expect(grid.records.get('d')!.get('a')).toEqual({ wins: 1, losses: 0, ties: 1 })
  })

  it('only compares weeks in the same year, so teams that never overlapped have no record', () => {
    const grid = allPlayGrid(seasons)
    expect(grid.records.get('c')!.get('e')).toEqual({ wins: 0, losses: 0, ties: 0 })
    expect(grid.records.get('e')!.get('c')).toEqual({ wins: 0, losses: 0, ties: 0 })
  })

  it('works on a single-season slice (same function, already filtered by the page)', () => {
    const grid = allPlayGrid([seasons[0]!])
    expect(grid.teams).toEqual(['a', 'b', 'c', 'd'])
    expect(grid.weeks).toBe(2)
    expect(grid.records.get('a')!.get('c')).toEqual({ wins: 1, losses: 1, ties: 0 })
    expect(grid.records.get('b')!.get('c')).toEqual({ wins: 2, losses: 0, ties: 0 })
  })

  it('totals each team across every opponent in scope', () => {
    const grid = allPlayGrid(seasons)
    expect(grid.totals.get('a')).toEqual({ wins: 6, losses: 5, ties: 1 })
    expect(grid.totals.get('b')).toEqual({ wins: 9, losses: 3, ties: 0 })
    for (const id of grid.teams) {
      const summed = { wins: 0, losses: 0, ties: 0 }
      for (const record of grid.records.get(id)!.values()) {
        summed.wins += record.wins
        summed.losses += record.losses
        summed.ties += record.ties
      }
      expect(grid.totals.get(id)).toEqual(summed)
    }
  })

  it('reports zero weeks and no records when there are no seasons', () => {
    expect(allPlayGrid([])).toEqual({ teams: [], records: new Map(), totals: new Map(), weeks: 0 })
  })
})
