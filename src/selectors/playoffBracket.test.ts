import { isBracketTeam, leagueBrackets, playoffsUnderway, type BracketGame, type BracketSide, type PlayoffWeek } from './playoffBracket'
import type { SeedRow } from './playoffSeeding'

// Twelve seeds, team `t<seed>`; regular-season points fall with the seed unless a test says otherwise.
const row = (seed: number, pointsFor = 2000 - seed * 10): SeedRow => ({
  memberId: `t${seed}`,
  wins: 0,
  losses: 0,
  ties: 0,
  winPct: 0,
  pointsFor,
  seed,
  divisionRank: 1,
  divisionWinner: false,
  guaranteedSpot: false,
  inPlayoffs: seed <= 6,
  bye: seed <= 2,
})
const SEEDS = Array.from({ length: 12 }, (_, i) => row(i + 1))

/** A week where team `t<seed>` scored `points[seed]`. */
const week = (n: number, points: Record<number, number>, final = true): PlayoffWeek => ({
  week: n,
  final,
  points: new Map(Object.entries(points).map(([seed, p]) => [`t${seed}`, p])),
})

const label = (side: BracketSide) => (isBracketTeam(side) ? side.seed : side.pending)
const pairs = (games: readonly BracketGame[]) => games.map((g) => g.sides.map(label))

describe('leagueBrackets before a game is played', () => {
  const { playoffs, toilet } = leagueBrackets(SEEDS, [], 15)

  it('gives seeds 1–2 the playoff bye and pairs 3v6, 4v5 in week 15', () => {
    const [r1] = playoffs.rounds
    expect(r1!.week).toBe(15)
    expect(r1!.byes.map((t) => t.seed)).toEqual([1, 2])
    expect(pairs(r1!.games)).toEqual([[3, 6], [4, 5]])
    expect(r1!.games.every((g) => g.status === 'upcoming')).toBe(true)
  })

  it('gives seeds 11–12 the toilet bowl bye and pairs 7v10, 8v9', () => {
    const [r1] = toilet.rounds
    expect(r1!.byes.map((t) => t.seed)).toEqual([11, 12])
    expect(pairs(r1!.games)).toEqual([[7, 10], [8, 9]])
  })

  it('holds round two and three places for whoever the earlier rounds send on', () => {
    expect(pairs(playoffs.rounds[1]!.games)).toEqual([
      [1, 'Lowest seed left'],
      [2, 'Highest seed left'],
      ['Quarterfinal loser', 'Quarterfinal loser'],
    ])
    expect(pairs(toilet.rounds[1]!.games)).toEqual([
      ['Highest seed to lose', 12],
      ['Lowest seed to lose', 11],
      ['Quarterfinal winner', 'Quarterfinal winner'],
    ])
    expect(playoffs.rounds[2]!.games.map((g) => g.label)).toEqual(['Championship', '3rd Place'])
    expect(toilet.rounds[2]!.games.map((g) => g.label)).toEqual(['Last Place', '9th Place'])
    expect(pairs(toilet.rounds[2]!.games)).toEqual([
      ['Semifinal loser', 'Semifinal loser'],
      ['Semifinal winner', 'Semifinal winner'],
    ])
  })
})

describe('leagueBrackets reseeds round two', () => {
  it('sends seed 1 against the lowest seed to win (6 and 4 win: 1v6, 2v4)', () => {
    const wk15 = week(15, { 3: 90, 6: 110, 4: 120, 5: 100, 7: 1, 8: 1, 9: 1, 10: 1 })
    const [, r2] = leagueBrackets(SEEDS, [wk15], 15).playoffs.rounds
    expect(pairs(r2!.games)).toEqual([[1, 6], [2, 4], [3, 5]])
    expect(r2!.games[2]!.label).toBe('5th Place')
  })

  it('in the toilet bowl moves the LOSERS on, the best one to meet 12 (7 and 9 lose: 7v12, 9v11)', () => {
    const wk15 = week(15, { 7: 80, 10: 130, 8: 140, 9: 70, 3: 1, 4: 1, 5: 1, 6: 1 })
    const { rounds } = leagueBrackets(SEEDS, [wk15], 15).toilet
    expect(rounds[0]!.games.map((g) => g.winnerId)).toEqual(['t10', 't8'])
    expect(pairs(rounds[1]!.games)).toEqual([[7, 12], [9, 11], [8, 10]])
    expect(rounds[1]!.games[2]!.label).toBe('7th Place')
  })

  it('plays the final rounds from the semifinal results', () => {
    const wk15 = week(15, { 3: 120, 6: 90, 4: 120, 5: 90, 7: 1, 10: 2, 8: 1, 9: 2 })
    const wk16 = week(16, { 1: 100, 5: 90, 2: 80, 3: 95, 4: 1, 6: 2, 7: 50, 12: 60, 8: 70, 11: 40, 9: 1, 10: 2 })
    const { playoffs, toilet } = leagueBrackets(SEEDS, [wk15, wk16], 15)
    // Semis 1v4 and 2v3: 1 and 3 win the title game's places, 2 and 4 play for 3rd.
    expect(pairs(playoffs.rounds[2]!.games)).toEqual([[1, 3], [2, 4]])
    // Toilet semis: 7v12 (7 lost) and 8v11 (11 lost) — the losers meet for last place.
    expect(pairs(toilet.rounds[2]!.games)).toEqual([[7, 11], [8, 12]])
  })
})

describe('leagueBrackets results', () => {
  it('breaks a tied game on regular-season points, not the seed', () => {
    const seeds = SEEDS.map((r) => (r.seed === 6 ? row(6, 2500) : r))
    const wk15 = week(15, { 3: 100, 6: 100, 4: 1, 5: 2 })
    const [game] = leagueBrackets(seeds, [wk15], 15).playoffs.rounds[0]!.games
    expect(game!.winnerId).toBe('t6')
  })

  it('shows a week in progress as live, with no winner', () => {
    const wk15 = week(15, { 3: 40.5, 6: 12 }, false)
    const [game, other] = leagueBrackets(SEEDS, [wk15], 15).playoffs.rounds[0]!.games
    expect(game!.status).toBe('live')
    expect(game!.winnerId).toBeUndefined()
    expect(game!.sides.map((s) => (isBracketTeam(s) ? s.score : undefined))).toEqual([40.5, 12])
    expect(other!.status).toBe('upcoming')
  })
})

describe('playoffsUnderway', () => {
  it('is false until a playoff score is on the board', () => {
    expect(playoffsUnderway([])).toBe(false)
    expect(playoffsUnderway([week(15, { 3: 0, 6: 0 }, false)])).toBe(false)
    expect(playoffsUnderway([week(15, { 3: 4.2 }, false)])).toBe(true)
    expect(playoffsUnderway([week(15, {}, true)])).toBe(true)
  })
})
