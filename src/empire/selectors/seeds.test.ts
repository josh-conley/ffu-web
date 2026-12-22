import type { BracketMatch } from '@/empire/data/types'
import { decided, game, season, team } from '@/empire/test/seasonFixture'
import { byeTeams } from './brackets'
import { seedingDiscrepancies } from './consistency'
import { finalPlaces } from './placements'
import { consolationFormat, seeds } from './seeds'
import { gameLabel } from './weeks'

// Twelve teams in three divisions, shaped like 2024: division 1 has the four best records, but its
// champion alone gets a bye; division 2's champion (18-10) takes the other; division 3's champion
// (13-15) gets in at 6 over better records.
const rec = (wins: number, losses: number) => ({ wins, losses, ties: 0 })
const teams = [
  team(1, 'a', { division: 1, record: rec(24, 4), pointsFor: 1900 }),
  team(2, 'b', { division: 1, record: rec(21, 7), pointsFor: 2000 }),
  team(3, 'c', { division: 1, record: rec(20, 8), pointsFor: 1930 }),
  team(4, 'd', { division: 1, record: rec(20, 8), pointsFor: 1840 }),
  team(5, 'e', { division: 2, record: rec(18, 10), pointsFor: 1900 }),
  team(6, 'f', { division: 2, record: rec(18, 10), pointsFor: 1800 }),
  team(7, 'g', { division: 2, record: rec(17, 11), pointsFor: 1780 }),
  team(8, 'h', { division: 3, record: rec(13, 15), pointsFor: 1580 }),
  team(9, 'i', { division: 3, record: rec(10, 18), pointsFor: 1390 }),
  team(10, 'j', { division: 3, record: rec(4, 24), pointsFor: 1320 }),
  team(11, 'k', { division: 2, record: rec(2, 26), pointsFor: 400 }),
  team(12, 'l', { division: 3, record: rec(0, 28), pointsFor: 240 }),
]

const order = (s: ReturnType<typeof season>) => [...seeds(s)].sort((x, y) => x[1] - y[1]).map(([rosterId]) => rosterId)

describe('seeds', () => {
  it('gives the byes to the top two division champions, then seeds by record with every champion in', () => {
    // Byes: 1 and 5 (champions), not 2 (21-7). Field: 2, 3, 4 by record (3 over 4 on points), then 8
    // (a 13-15 champion) over 6 and 7.
    expect(order(season({ teams }))).toEqual([1, 5, 2, 3, 4, 8, 6, 7, 9, 10, 11, 12])
  })

  it('seeds purely by record (then points) without divisions', () => {
    expect(order(season({ teams: teams.map((t) => ({ ...t, division: null })) }))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  })
})

const bracket = (round: number, match: number, ids: [number | null, number | null], place: number | null = null, sources: BracketMatch['sources'] = [null, null]): BracketMatch => ({
  round,
  match,
  rosterIds: ids,
  sources,
  winner: null,
  loser: null,
  place,
})
const fromWinner = (match: number) => ({ match, outcome: 'winner' as const })

const winners = [bracket(1, 1, [3, 4]), bracket(1, 2, [2, 8]), bracket(2, 3, [1, null], null, [null, fromWinner(1)]), bracket(2, 4, [5, null], null, [null, fromWinner(2)])]

describe('consolationFormat', () => {
  it('is a toilet bowl when the worst teams get the byes, a consolation bracket when the best do', () => {
    const toilet = [bracket(1, 1, [9, 6]), bracket(1, 2, [10, 7]), bracket(2, 3, [12, null], null, [null, fromWinner(1)]), bracket(2, 4, [11, null], null, [null, fromWinner(2)])]
    const consolation = [bracket(1, 1, [9, 12]), bracket(1, 2, [10, 11]), bracket(2, 3, [6, null], null, [null, fromWinner(1)]), bracket(2, 4, [7, null], null, [null, fromWinner(2)])]
    expect(consolationFormat(season({ teams, brackets: { winners, consolation: toilet } }))).toBe('toilet_bowl')
    expect(consolationFormat(season({ teams, brackets: { winners, consolation } }))).toBe('consolation')
    expect(consolationFormat(season({ teams }))).toBeNull()
  })

  it("places a toilet bowl's games from the bottom: its final decides 11th and 12th", () => {
    const toilet = [
      bracket(1, 1, [9, 6]),
      bracket(1, 2, [10, 7]),
      bracket(2, 3, [12, 9], null, [null, fromWinner(1)]),
      bracket(2, 4, [11, 10], null, [null, fromWinner(2)]),
      { ...decided(3, 6, 12, 11, 1), round: 3 },
    ]
    const s = season({
      teams,
      playoffWeeks: [15, 16, 17],
      brackets: { winners, consolation: toilet },
      games: [game(17, [12, 60], [11, 90], { kind: 'consolation', bracket: { round: 3, match: 6, place: 1 } })],
    })
    // 11 outscored 12 in the 12th-place game, so 12 finishes last.
    expect(finalPlaces(s).get(12)).toBe(12)
    expect(finalPlaces(s).get(11)).toBe(11)
    expect(gameLabel(s, s.games[0]!)).toBe('Toilet Bowl final (12th place)')
  })
})

describe('seedingDiscrepancies', () => {
  it('passes a bracket drawn by the bylaws and names one that is not', () => {
    // Seeds: 1, 5 byes; 3 v 6 is 2 v 8; 4 v 5 is 3 v 4.
    const drawn = [bracket(1, 1, [3, 4]), bracket(1, 2, [2, 8]), bracket(2, 3, [1, null], null, [null, fromWinner(1)]), bracket(2, 4, [5, null], null, [null, fromWinner(2)])]
    expect(seedingDiscrepancies(season({ teams, brackets: { winners: drawn, consolation: [] } }))).toEqual([])
    const wrong = [bracket(1, 1, [3, 4]), bracket(1, 2, [5, 8]), bracket(2, 3, [1, null], null, [null, fromWinner(1)]), bracket(2, 4, [2, null], null, [null, fromWinner(2)])]
    expect(seedingDiscrepancies(season({ teams, brackets: { winners: wrong, consolation: [] } }))).toHaveLength(2)
  })
})

describe('byeTeams', () => {
  it("lists the teams placed straight into the next round, and nobody once they've entered", () => {
    expect(byeTeams(winners, 1)).toEqual([1, 5])
    expect(byeTeams(winners, 2)).toEqual([])
  })
})
