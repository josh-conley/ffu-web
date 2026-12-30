import type { PlayerMap, SeasonData, SeasonLineups, SeasonTeam } from '@/data'
import { seasonAwards } from './seasonAwards'

const team = (memberId: string, finalPlacement: number, pointsFor: number, extra: Partial<SeasonTeam> = {}): SeasonTeam => ({
  memberId,
  finalPlacement,
  record: { wins: 8, losses: 6, ties: 0 },
  points: { for: pointsFor, against: pointsFor - 100 },
  promoted: false,
  relegated: false,
  ...extra,
})

const game = (week: number, a: string, aScore: number, b: string, bScore: number) => ({
  week,
  isPlayoff: false,
  participants: [
    { memberId: a, score: aScore },
    { memberId: b, score: bScore },
  ],
})

const season = (year: string, tier: SeasonData['tier'], teams: SeasonTeam[], games: SeasonData['games']): SeasonData => ({
  schemaVersion: 1,
  tier,
  year,
  era: 'sleeper',
  platformLeagueId: `${year}-${tier}`,
  teams,
  games,
})

/** Pad a fixture to a full 12-team league so bottom-three relegation has a real field. */
const withFillers = (teams: SeasonTeam[], prefix: string): SeasonTeam[] => {
  const placed = new Set(teams.map((t) => t.finalPlacement))
  const out = [...teams]
  let n = 1
  for (let place = 1; place <= 12; place++) {
    if (!placed.has(place)) out.push(team(`${prefix}${n++}`, place, 100))
  }
  return out
}

const seasons: SeasonData[] = [
  season(
    '2024',
    'PREMIER',
    withFillers([team('a', 1, 6000), team('b', 2, 3000)], 'z'),
    [game(1, 'a', 150, 'b', 100), game(2, 'a', 80, 'b', 90), game(3, 'a', 100, 'b', 70)],
  ),
  season(
    '2025',
    'PREMIER',
    withFillers([team('a', 1, 4500), team('b', 2, 1200), team('c', 3, 900, { relegated: true })], 'p'),
    [
      game(1, 'a', 150, 'b', 100),
      game(2, 'b', 100, 'c', 101),
      game(3, 'c', 70, 'a', 80),
    ],
  ),
  season(
    '2025',
    'MASTERS',
    withFillers([team('d', 1, 1400), team('e', 2, 1000)], 'm'),
    [game(1, 'd', 120, 'e', 110), game(2, 'd', 130, 'e', 100), game(3, 'd', 90, 'e', 80)],
  ),
]

const PLAYERS: PlayerMap = {
  qb1: { name: 'QB One', position: 'QB' },
  qb2: { name: 'QB Two', position: 'QB' },
  rb1: { name: 'RB One', position: 'RB' },
  rb3: { name: 'RB Three', position: 'RB' },
  wr1: { name: 'WR One', position: 'WR' },
}

const lineups: SeasonLineups[] = [
  {
    schemaVersion: 1,
    tier: 'PREMIER',
    year: '2025',
    slots: ['QB', 'RB', 'WR'],
    weeks: [
      {
        week: 1,
        teams: [
          {
            memberId: 'a',
            starters: [
              { playerId: 'qb1', points: 20 },
              { playerId: 'rb1', points: 15 },
              { playerId: 'wr1', points: 10 },
            ],
            bench: [],
          },
          {
            memberId: 'b',
            starters: [
              { playerId: 'qb2', points: 10 },
              { playerId: 'rb1', points: 15 },
              { playerId: 'wr1', points: 10 },
            ],
            bench: [{ playerId: 'rb3', points: 25 }],
          },
        ],
      },
    ],
  },
]

describe('seasonAwards', () => {
  const result = seasonAwards({ seasons, lineups, players: PLAYERS, year: '2025' })!

  it('returns undefined for a year with no seasons', () => {
    expect(seasonAwards({ seasons, year: '2019' })).toBeUndefined()
  })

  it('lists leagues in prestige order with champion and runner-up, and the final table', () => {
    expect(result.leagues.map((l) => l.tier)).toEqual(['PREMIER', 'MASTERS'])
    expect(result.leagues[0]).toMatchObject({ champion: { rank: 1, team: { memberId: 'a' } }, runnerUp: { rank: 2, team: { memberId: 'b' } } })
    expect(result.leagues[0]!.standings.slice(0, 3).map((r) => r.team.memberId)).toEqual(['a', 'b', 'c'])
  })

  it('derives three up and three down from final places, not the legacy stored flags', () => {
    const premierMoves = result.leagues[0]!.standings
    const masterMoves = result.leagues[1]!.standings
    // Premier cannot go up; places 1–3 have no move, places 10–12 go down (c's stored flag is ignored).
    expect(premierMoves.filter((r) => r.move === 'promoted')).toHaveLength(0)
    expect(premierMoves.filter((r) => r.move === 'relegated').map((r) => r.rank)).toEqual([10, 11, 12])
    expect(premierMoves.find((r) => r.team.memberId === 'c')!.move).toBeUndefined()
    // Masters: 1–3 go up, 10–12 go down.
    expect(masterMoves.filter((r) => r.move === 'promoted').map((r) => r.team.memberId).slice(0, 2)).toEqual(['d', 'e'])
    expect(masterMoves.filter((r) => r.move === 'promoted')).toHaveLength(3)
    expect(masterMoves.filter((r) => r.move === 'relegated')).toHaveLength(3)
  })

  it('picks the UPR No. 1 and top scorer across all leagues', () => {
    expect(result.uprLeader).toEqual({ memberId: 'a', tier: 'PREMIER', upr: 155 })
    expect(result.topScorer).toEqual({ memberId: 'a', tier: 'PREMIER', pointsFor: 4500 })
  })

  it('derives the single-game records from the regular season of the chosen year only', () => {
    expect(result.highestGame).toMatchObject({ memberId: 'a', score: 150, opponentId: 'b', week: 1, year: '2025' })
    expect(result.lowestGame).toMatchObject({ memberId: 'c', score: 70, week: 3 })
    expect(result.biggestBlowout).toMatchObject({ margin: 50, winnerId: 'a', week: 1 })
    expect(result.closestGame).toMatchObject({ margin: 1, winnerId: 'c', week: 2 })
  })

  it('ranks the best and worst lineup efficiency when lineup data and players are given', () => {
    expect(result.bestLineup).toMatchObject({ memberId: 'a', tier: 'PREMIER', efficiency: 1, lost: 0 })
    expect(result.worstLineup).toMatchObject({ memberId: 'b', tier: 'PREMIER', lost: 10, lostPerGame: 10, weeks: 1 })
    expect(result.worstLineup!.efficiency).toBeCloseTo(35 / 45)
  })

  it('leaves lineup awards empty without players or lineup data', () => {
    const noPlayers = seasonAwards({ seasons, lineups, year: '2025' })!
    expect(noPlayers.bestLineup).toBeUndefined()
    expect(noPlayers.worstLineup).toBeUndefined()
    const oldYear = seasonAwards({ seasons, lineups, players: PLAYERS, year: '2024' })!
    expect(oldYear.bestLineup).toBeUndefined()
  })

  it('finds milestones passed in the year from the prior career total', () => {
    expect(result.milestones).toContainEqual({ memberId: 'a', category: 'pointsFor', milestone: 10000 })
    const prior = seasonAwards({ seasons, lineups, players: PLAYERS, year: '2024' })!
    expect(prior.milestones.filter((m) => m.memberId === 'a' && m.category === 'pointsFor' && m.milestone === 10000)).toEqual([])
  })

  it('has no Cup champion for a year without a Cup', () => {
    expect(result.cupChampion).toBeUndefined()
  })
})
