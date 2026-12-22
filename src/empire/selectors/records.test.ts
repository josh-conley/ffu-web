import { fourTeamSeason, game, season, team } from '@/empire/test/seasonFixture'
import { seasonDiscrepancies } from './consistency'
import { median, medianResults, teamResults, weeklyMedians, winPct } from './records'

describe('median', () => {
  it('is the middle score, or the mean of the middle two', () => {
    expect(median([3, 1, 2])).toBe(2)
    expect(median([4, 1, 3, 2])).toBe(2.5)
    expect(median([])).toBe(0)
  })
})

describe('teamResults', () => {
  it('splits each week into the head-to-head game and the median game', () => {
    const s = fourTeamSeason()
    // Week 1 median 95 (90/100), week 2 median 100 (95/105).
    expect(weeklyMedians(s)).toEqual(
      new Map([
        [1, 95],
        [2, 100],
      ]),
    )
    const r = teamResults(s)
    expect(r.get(1)).toEqual({ h2h: { wins: 2, losses: 0, ties: 0 }, median: { wins: 2, losses: 0, ties: 0 }, pointsFor: 230, pointsAgainst: 195, games: 2 })
    expect(r.get(2)).toMatchObject({ h2h: { wins: 1, losses: 1, ties: 0 }, median: { wins: 2, losses: 0, ties: 0 } })
    // Playoff games aren't regular-season results.
    expect(r.get(4)!.games).toBe(2)
  })

  it('counts a score level with the median, or with the opponent, as a tie', () => {
    const s = season({ regularSeasonWeeks: 1, lastFinalWeek: 1, games: [game(1, [1, 100], [2, 100]), game(1, [3, 90], [4, 110])] })
    const r = teamResults(s)
    expect(r.get(1)!.h2h).toEqual({ wins: 0, losses: 0, ties: 1 })
    expect(r.get(1)!.median).toEqual({ wins: 0, losses: 0, ties: 1 })
  })

  it('leaves out weeks still being played, and the median when the league has none', () => {
    const s = season({ medianGame: false, lastFinalWeek: 1, currentWeek: 2, games: [game(1, [1, 100], [2, 90]), game(2, [1, 50], [2, 60])] })
    expect(teamResults(s).get(1)).toMatchObject({ h2h: { wins: 1, losses: 0, ties: 0 }, median: { wins: 0, losses: 0, ties: 0 }, games: 1 })
  })
})

describe('winPct', () => {
  it('counts ties as half and is 0 before any result', () => {
    expect(winPct({ wins: 1, losses: 1, ties: 2 })).toBe(0.5)
    expect(winPct({ wins: 0, losses: 0, ties: 0 })).toBe(0)
  })
})

describe('seasonDiscrepancies', () => {
  it('is empty when Sleeper agrees with the games', () => {
    expect(seasonDiscrepancies(fourTeamSeason())).toEqual([])
  })

  it('reports a record that disagrees, and points that drift too far', () => {
    const s = fourTeamSeason()
    s.teams[0] = team(1, 'a', { record: { wins: 3, losses: 1, ties: 0 }, pointsFor: 240 })
    expect(seasonDiscrepancies(s)).toEqual(['2024 roster 1: Sleeper says 3-1-0, games say 4-0-0', '2024 roster 1: Sleeper says 240 points, games sum to 230.00'])
  })

  it('says nothing until the regular season is final', () => {
    const s = fourTeamSeason({ lastFinalWeek: 1 })
    s.teams[0] = team(1, 'a', { record: { wins: 9, losses: 9, ties: 0 } })
    expect(seasonDiscrepancies(s)).toEqual([])
  })
})

describe('medianResults', () => {
  it("gives each team's median game in a final regular-season week, and nothing otherwise", () => {
    const s = fourTeamSeason()
    expect(medianResults(s, 1)).toEqual(
      new Map([
        [1, 'win'],
        [2, 'win'],
        [3, 'loss'],
        [4, 'loss'],
      ]),
    )
    expect(medianResults(s, 3).size).toBe(0)
    expect(medianResults({ ...s, medianGame: false }, 1).size).toBe(0)
    expect(medianResults({ ...s, lastFinalWeek: 0, status: 'in_season', currentWeek: 1 }, 1).size).toBe(0)
  })
})
