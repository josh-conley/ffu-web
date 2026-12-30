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

const seasons: SeasonData[] = [
  season(
    '2024',
    'PREMIER',
    [team('a', 1, 6000), team('b', 2, 3000)],
    [game(1, 'a', 150, 'b', 100), game(2, 'a', 80, 'b', 90), game(3, 'a', 100, 'b', 70)],
  ),
  season(
    '2025',
    'PREMIER',
    [team('a', 1, 4500), team('b', 2, 1200), team('c', 3, 900, { relegated: true })],
    [
      game(1, 'a', 150, 'b', 100),
      game(2, 'b', 100, 'c', 101),
      game(3, 'c', 70, 'a', 80),
    ],
  ),
  season(
    '2025',
    'MASTERS',
    [team('d', 1, 1400), team('e', 2, 1000)],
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
    expect(result.leagues[0]!.standings.map((r) => r.team.memberId)).toEqual(['a', 'b', 'c'])
    expect(result.leagues[0]!.standings[2]!.team.relegated).toBe(true)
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
