import { bracketMatch, matchup, rawLeague, rawRoster, rawSeason, resolveTest } from '@/empire/test/sleeperFixtures'
import { normalizeSeason } from './season'

describe('normalizeSeason', () => {
  it('maps the league settings', () => {
    const s = normalizeSeason(rawSeason(), resolveTest)
    expect(s).toMatchObject({ year: '2024', status: 'complete', regularSeasonWeeks: 2, playoffWeeks: [3], lastFinalWeek: 3, currentWeek: null, medianGame: true })
    expect(s.starterSlots).toEqual(['QB', 'RB', 'FLEX'])
    // A division Sleeper never named keeps a plain label.
    expect(s.divisions).toEqual([
      { id: 1, name: 'North' },
      { id: 2, name: 'Division 2' },
    ])
  })

  it('maps each roster to a team, in roster order, with Sleeper totals as facts', () => {
    const { teams } = normalizeSeason(rawSeason(), resolveTest)
    expect(teams.map((t) => t.rosterId)).toEqual([1, 2, 3, 4])
    expect(teams[0]).toEqual({
      rosterId: 1,
      managerId: 'm1',
      managerSource: 'owner',
      ownerName: 'One',
      teamName: 'Team One',
      division: 1,
      record: { wins: 4, losses: 0, ties: 0 },
      pointsFor: 200.5,
      pointsAgainst: 190.05,
    })
    // No team name set: null, not an empty string.
    expect(teams[1]!.teamName).toBeNull()
  })

  it('pairs each week by matchup id and places playoff games in their bracket', () => {
    const { games } = normalizeSeason(rawSeason(), resolveTest)
    expect(games).toHaveLength(6)
    expect(games[0]).toEqual({ week: 1, kind: 'regular', bracket: null, sides: [{ rosterId: 1, points: 120 }, { rosterId: 2, points: 100 }] })
    expect(games.filter((g) => g.week === 3).map((g) => [g.kind, g.bracket])).toEqual([
      ['playoff', { round: 1, match: 1, place: 1 }],
      ['consolation', { round: 1, match: 1, place: 1 }],
    ])
  })

  it("uses a commissioner's score override", () => {
    const raw = rawSeason()
    raw.matchups[1]![0] = matchup(1, 1, 120, { custom_points: 99 })
    expect(normalizeSeason(raw, resolveTest).games[0]!.sides[0].points).toBe(99)
  })

  it('refuses a playoff-week game that is in neither bracket', () => {
    const raw = rawSeason({ losers: [] })
    expect(() => normalizeSeason(raw, resolveTest)).toThrow('rosters 3 and 4 meet outside both brackets')
  })

  it('in season: stops at the week being played and knows which weeks are final', () => {
    const raw = rawSeason({ league: rawLeague({ status: 'in_season' }, { leg: 2, last_scored_leg: 1 }), winners: [], losers: [] })
    const s = normalizeSeason(raw, resolveTest)
    expect(s).toMatchObject({ status: 'in_season', currentWeek: 2, lastFinalWeek: 1, playoffWeeks: [3] })
    expect(new Set(s.games.map((g) => g.week))).toEqual(new Set([1, 2]))
  })

  it('works out the playoff weeks from the team count before a bracket exists', () => {
    const raw = rawSeason({ league: rawLeague({ status: 'in_season' }, { playoff_teams: 6, playoff_week_start: 15, leg: 2, last_scored_leg: 1 }), winners: [], losers: [] })
    expect(normalizeSeason(raw, resolveTest).playoffWeeks).toEqual([15, 16, 17])
  })

  it('rejects a status it does not know', () => {
    expect(() => normalizeSeason(rawSeason({ league: rawLeague({ status: 'archived' }) }), resolveTest)).toThrow('unknown status "archived"')
  })

  it('reads the bracket sources and places', () => {
    const raw = rawSeason({ winners: [bracketMatch(1, 1, 1, 2, 1, 1), { ...bracketMatch(2, 2, null, null, null, 3), t1_from: { l: 1 }, t2_from: { w: 1 } }] })
    const { winners } = normalizeSeason(raw, resolveTest).brackets
    expect(winners[1]!.sources).toEqual([
      { match: 1, outcome: 'loser' },
      { match: 1, outcome: 'winner' },
    ])
  })

  it('keeps a roster with no owner and no evidence as vacant', () => {
    const raw = rawSeason({ rosters: [rawRoster(1, null), rawRoster(2, 'u2'), rawRoster(3, 'u3'), rawRoster(4, 'u4')] })
    expect(normalizeSeason(raw, resolveTest).teams[0]).toMatchObject({ managerId: null, managerSource: 'vacant', ownerName: null, teamName: null })
  })
})
