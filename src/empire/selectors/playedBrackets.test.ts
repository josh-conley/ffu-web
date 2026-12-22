import type { BracketMatch } from '@/empire/data/types'
import { game, season, team } from '@/empire/test/seasonFixture'
import { bracketFixtures, playedBrackets } from './playedBrackets'
import { gamesInWeek } from './weeks'

const rec = (wins: number) => ({ wins, losses: 10 - wins, ties: 0 })
const m = (round: number, match: number, ids: [number | null, number | null], sources: BracketMatch['sources'] = [null, null], place: number | null = null): BracketMatch => ({ round, match, rosterIds: ids, sources, winner: null, loser: null, place })
const winnerOf = (match: number) => ({ match, outcome: 'winner' as const })
const loserOf = (match: number) => ({ match, outcome: 'loser' as const })

// Eight teams, no divisions: 1-4 in the playoffs, 5-8 in the losers bracket. Round 1 (week 15) is
// final; Sleeper hasn't recorded it yet. Week 16 isn't scheduled.
const teams = [1, 2, 3, 4, 5, 6, 7, 8].map((r) => team(r, `m${r}`, { record: rec(10 - r), pointsFor: 1000 - r }))
const winners = [m(1, 1, [1, 4]), m(1, 2, [2, 3]), m(2, 3, [null, null], [winnerOf(1), winnerOf(2)], 1), m(2, 4, [null, null], [loserOf(1), loserOf(2)], 3)]
// A toilet bowl: the two worst teams (7, 8) have byes, and in round 1 the LOSER advances: 5 v 6's
// loser meets 7, its winner meets 8.
const toiletByes = [m(1, 1, [5, 6]), m(2, 2, [7, null], [null, winnerOf(1)], 1), m(2, 3, [8, null], [null, loserOf(1)], 3)]
const base = season({
  teams,
  status: 'post_season',
  playoffWeeks: [15, 16],
  lastFinalWeek: 15,
  currentWeek: 16,
  games: [
    game(15, [1, 100], [4, 120], { kind: 'playoff', bracket: { round: 1, match: 1, place: null } }),
    game(15, [2, 110], [3, 90], { kind: 'playoff', bracket: { round: 1, match: 2, place: null } }),
    game(15, [5, 80], [6, 60], { kind: 'consolation', bracket: { round: 1, match: 1, place: null } }),
  ],
  brackets: { winners, consolation: toiletByes },
})

describe('playedBrackets', () => {
  it("records a final round Sleeper hasn't yet, and fills the next round from it", () => {
    const { winners: w } = playedBrackets(base)
    expect(w[0]).toMatchObject({ winner: 4, loser: 1 })
    expect(w[2]!.rosterIds).toEqual([4, 2])
    expect(w[3]!.rosterIds).toEqual([1, 3])
  })

  it('advances the loser in a toilet bowl', () => {
    const { consolation: c } = playedBrackets(base)
    // 6 scored less than 5, so 6 "wins" its way on to face 7.
    expect(c[0]).toMatchObject({ winner: 6, loser: 5 })
    expect(c[1]!.rosterIds).toEqual([7, 6])
    expect(c[2]!.rosterIds).toEqual([8, 5])
  })

  it('leaves the season data itself alone (Sleeper\'s record stays as it was)', () => {
    playedBrackets(base)
    expect(base.brackets.winners[0]!.winner).toBeNull()
  })

  it('leaves a tie for Sleeper to break', () => {
    const tied = { ...base, games: base.games.map((g, i) => (i === 0 ? game(15, [1, 100], [4, 100], { kind: 'playoff', bracket: g.bracket }) : g)) }
    expect(playedBrackets(tied).winners[0]!.winner).toBeNull()
  })
})

describe('bracketFixtures', () => {
  it("turns an unscheduled round's known matches into 0-0 games, and steps aside once Sleeper schedules it", () => {
    const fixtures = bracketFixtures(base, 16)
    expect(fixtures.map((g) => [g.kind, g.bracket?.place, g.sides.map((s) => s.rosterId)])).toEqual([
      ['playoff', 1, [4, 2]],
      ['playoff', 3, [1, 3]],
      ['consolation', 1, [7, 6]],
      ['consolation', 3, [8, 5]],
    ])
    expect(gamesInWeek(base, 16)).toEqual(fixtures)
    expect(bracketFixtures(base, 15)).toEqual([])
  })
})
