import type { LeagueRosterSummary, SeasonData } from '@/data'
import type { Tier } from '@/config/types'
import { activeMemberIds, careerStats, careerFor, careerUpr, championshipTitles, currentLeague, membersByLeague, membersById } from './career'
import { divisionWinnerIds } from './standings'
import type { CupGame } from './cupHistory'
import premier2024 from '../../public/data/2024/premier.json'

const seasons: SeasonData[] = [
  {
    schemaVersion: 1, tier: 'PREMIER', year: '2023', era: 'sleeper', platformLeagueId: 'x',
    divisions: [{ id: 1, name: 'East' }],
    teams: [
      { memberId: 'a', record: { wins: 10, losses: 4, ties: 0 }, points: { for: 1500, against: 1300 }, finalPlacement: 1, promoted: false, relegated: false, divisionId: 1 },
      { memberId: 'b', record: { wins: 4, losses: 10, ties: 0 }, points: { for: 1200, against: 1450 }, finalPlacement: 8, promoted: false, relegated: false, divisionId: 1 },
    ],
    games: [
      { week: 1, isPlayoff: false, participants: [{ memberId: 'a', score: 110 }, { memberId: 'b', score: 100 }] },
      { week: 16, isPlayoff: true, round: 'Championship', bracket: 'championship', participants: [{ memberId: 'a', score: 130 }, { memberId: 'b', score: 90 }] },
    ],
  },
  {
    schemaVersion: 1, tier: 'PREMIER', year: '2024', era: 'sleeper', platformLeagueId: 'x',
    teams: [
      { memberId: 'a', record: { wins: 7, losses: 7, ties: 0 }, points: { for: 1400, against: 1400 }, finalPlacement: 2, promoted: false, relegated: false },
    ],
    games: [],
  },
]

describe('careerStats (synthetic)', () => {
  const career = careerStats(seasons)

  it('sums record/points across seasons and counts placements', () => {
    const a = career.get('a')!
    expect(a.seasons).toBe(2)
    expect({ w: a.wins, l: a.losses }).toEqual({ w: 17, l: 11 })
    expect(a.pointsFor).toBe(2900)
    expect(a.championships).toBe(1) // 2023 finalPlacement 1
    expect(a.runnerUps).toBe(1) // 2024 finalPlacement 2
    expect(a.bestFinish).toBe(1)
    expect(a.playoffAppearances).toBe(1) // reached the 2023 championship bracket
    expect(a.firstYear).toBe(2023) // FFU debut (derived, not a stored joinedYear)
    expect(a.lastYear).toBe(2024)
    expect(a.isActive).toBe(true) // played the latest season (2024)
  })

  it('marks a member who missed the latest season inactive', () => {
    const b = careerStats(seasons).get('b')!
    expect(b.lastYear).toBe(2023)
    expect(b.isActive).toBe(false) // last played 2023; latest season is 2024
  })

  it('derives the current league for active members only', () => {
    expect(currentLeague(career.get('a')!)).toBe('PREMIER')
    expect(currentLeague(career.get('b')!)).toBeUndefined() // inactive → no current league
  })

  it('flags division winners (pennants) per finish', () => {
    const a = career.get('a')!
    expect(a.finishes.find((f) => f.year === '2023')?.wonDivision).toBe(true) // best record in the division
    expect(a.finishes.find((f) => f.year === '2024')?.wonDivision).toBe(false) // season has no divisions
    expect(career.get('b')!.finishes.find((f) => f.year === '2023')?.wonDivision).toBe(false)
  })

  it('exposes championship titles + playoff tiers by league', () => {
    const a = careerStats(seasons).get('a')!
    expect(championshipTitles(a)).toEqual([{ year: '2023', tier: 'PREMIER' }]) // won 2023 Premier
    expect(a.playoffTiers).toEqual(['PREMIER']) // reached the 2023 Premier championship bracket
  })

  it('derives the career columns (playoff record, finishes, high/low, tier counts, avg rank)', () => {
    const a = careerStats(seasons).get('a')!
    // Playoff W-L from the games played: the 2023 Championship (2024 has none on file).
    expect({ w: a.playoffWins, l: a.playoffLosses }).toEqual({ w: 1, l: 0 })
    expect(a.thirdPlaceFinishes).toBe(0)
    expect(a.lastPlaceFinishes).toBe(0)
    // The regular season by default: the week-1 110, not the Championship's 130.
    expect(a.careerHighGame).toBe(110)
    expect(a.careerLowGame).toBe(110)
    expect({ p: a.premierSeasons, m: a.mastersSeasons, n: a.nationalSeasons }).toEqual({ p: 2, m: 0, n: 0 })
    expect(a.averageSeasonRank).toBe(1.5) // placements 1 and 2
  })

  it('credits a playoff loss from the game', () => {
    const b = careerStats(seasons).get('b')!
    expect({ w: b.playoffWins, l: b.playoffLosses }).toEqual({ w: 0, l: 1 })
    expect(b.careerHighGame).toBe(100) // the regular-season game, not the Championship's 90
    expect(b.averageSeasonRank).toBe(8)
  })
})

describe('careerStats by game type', () => {
  const cup = (a: [string, number], b: [string, number], week = 6): CupGame => ({
    year: '2023', round: 'Round of 36', week,
    a: { ffuId: a[0], tier: 'PREMIER', score: a[1] },
    b: { ffuId: b[0], tier: 'PREMIER', score: b[1] },
  })

  it('adds postseason games to the stored regular-season record and points', () => {
    const a = careerStats(seasons, { types: new Set(['regular', 'postseason']) }).get('a')!
    expect({ w: a.wins, l: a.losses, pf: a.pointsFor, pa: a.pointsAgainst }).toEqual({ w: 18, l: 11, pf: 3030, pa: 2790 })
    expect([a.careerHighGame, a.careerLowGame]).toEqual([130, 110])
  })

  it('counts the postseason alone when the regular season is off', () => {
    const a = careerStats(seasons, { types: new Set(['postseason']) }).get('a')!
    expect({ w: a.wins, l: a.losses, pf: a.pointsFor }).toEqual({ w: 1, l: 0, pf: 130 })
    expect(a.seasons).toBe(2) // seasons and finishes don't depend on the game types
    expect(a.championships).toBe(1)
  })

  it('keeps the playoff record whatever the game types', () => {
    const a = careerStats(seasons, { types: new Set(['cup']) }).get('a')!
    expect({ w: a.playoffWins, l: a.playoffLosses }).toEqual({ w: 1, l: 0 })
  })

  it("adds Cup games, but a Cup game that is also the pair's league game only once", () => {
    const cups = [cup(['a', 140], ['b', 120], 9), cup(['a', 110], ['b', 100], 1)] // week 1 is their league game
    const both = careerStats(seasons, { types: new Set(['regular', 'cup']), cups }).get('a')!
    expect({ w: both.wins, l: both.losses, pf: both.pointsFor }).toEqual({ w: 18, l: 11, pf: 3040 })
    const cupOnly = careerStats(seasons, { types: new Set(['cup']), cups }).get('a')!
    expect({ w: cupOnly.wins, l: cupOnly.losses, pf: cupOnly.pointsFor }).toEqual({ w: 2, l: 0, pf: 250 })
    expect([cupOnly.careerHighGame, cupOnly.careerLowGame]).toEqual([140, 110])
  })

  it("on a one-league view, counts a Cup game for that league's team alone", () => {
    const cross: CupGame = { ...cup(['a', 140], ['z', 120], 9), b: { ffuId: 'z', tier: 'NATIONAL', score: 120 } }
    const career = careerStats(seasons, { types: new Set(['cup']), cups: [cross] })
    expect(career.get('a')?.wins).toBe(1)
    expect(career.has('z')).toBe(false)
  })
})

describe('careerUpr (mean of per-season UPRs)', () => {
  // Two seasons of regular-season games for 'x', each with its OWN high/low, so the average-of-
  // seasons result is distinct from a pooled-career UPR (which would be 131.5 here).
  const uprSeasons: SeasonData[] = [
    {
      schemaVersion: 1, tier: 'PREMIER', year: '2020', era: 'sleeper', platformLeagueId: 'x',
      teams: [],
      // Weeks 3-4 repeat weeks 1-2: a season needs UPR_MIN_WEEKS before it is rated, and repeating
      // the pair leaves the average, high, low and win% — every UPR input — exactly where they were.
      games: [
        { week: 1, isPlayoff: false, participants: [{ memberId: 'x', score: 110 }, { memberId: 'y', score: 90 }] },
        { week: 2, isPlayoff: false, participants: [{ memberId: 'x', score: 100 }, { memberId: 'y', score: 105 }] },
        { week: 3, isPlayoff: false, participants: [{ memberId: 'x', score: 110 }, { memberId: 'y', score: 90 }] },
        { week: 4, isPlayoff: false, participants: [{ memberId: 'x', score: 100 }, { memberId: 'y', score: 105 }] },
      ],
    },
    {
      schemaVersion: 1, tier: 'PREMIER', year: '2021', era: 'sleeper', platformLeagueId: 'x',
      teams: [],
      games: [
        { week: 1, isPlayoff: false, participants: [{ memberId: 'x', score: 130 }, { memberId: 'y', score: 120 }] },
        { week: 2, isPlayoff: false, participants: [{ memberId: 'x', score: 70 }, { memberId: 'y', score: 60 }] },
        { week: 3, isPlayoff: false, participants: [{ memberId: 'x', score: 130 }, { memberId: 'y', score: 120 }] },
        { week: 4, isPlayoff: false, participants: [{ memberId: 'x', score: 70 }, { memberId: 'y', score: 60 }] },
      ],
    },
  ]

  it('averages each season UPR rather than pooling all games', () => {
    // 2020 UPR = (105*6 + (110+100)*2 + 0.5*400)/10 = 125; 2021 = (100*6 + (130+70)*2 + 400)/10 = 140.
    expect(careerUpr(uprSeasons).get('x')).toBeCloseTo(132.5, 5) // mean(125, 140), not pooled 131.5
  })
})

describe('careerFor (real 2024 Premier)', () => {
  it('credits the 2024 champion (ffu-009) with a championship', () => {
    const c = careerFor([premier2024 as unknown as SeasonData], 'ffu-009')
    expect(c?.championships).toBe(1)
    expect(c?.bestFinish).toBe(1)
  })
})

describe('membersByLeague', () => {
  const { current, past } = membersByLeague(seasons)

  it('groups active members by their latest-season league', () => {
    // latest season is 2024 Premier; only 'a' played it
    expect(current).toEqual([{ tier: 'PREMIER', members: [expect.objectContaining({ memberId: 'a' })] }])
  })

  it('puts members who missed the latest season in past', () => {
    expect(past.map((c) => c.memberId)).toEqual(['b']) // last played 2023
  })
})

describe('membersByLeague with the current season\'s rosters', () => {
  const roster = (tier: Tier, memberIds: string[]): LeagueRosterSummary => ({
    tier, year: '2025', leagueId: 'l', memberIds, claimed: memberIds.length, totalRosters: memberIds.length,
  })

  it('groups by where a member is signed up NOW, not where they last finished', () => {
    // 'a' played 2024 Premier but is in Masters for the season being played.
    const { current } = membersByLeague(seasons, [roster('MASTERS', ['a'])])
    expect(current).toEqual([{ tier: 'MASTERS', members: [expect.objectContaining({ memberId: 'a' })] }])
  })

  it('includes a first-time member who has never finished a season', () => {
    const { current } = membersByLeague(seasons, [roster('NATIONAL', ['a', 'newcomer'])])
    const members = current[0]!.members
    expect(members.map((c) => c.memberId)).toEqual(['a', 'newcomer'])
    // An empty career, not a missing row — the directory must be able to list and open them.
    expect(members[1]).toMatchObject({ memberId: 'newcomer', seasons: 0, wins: 0, finishes: [] })
  })

  it('moves a member who did not sign up this season into past, even if they played last season', () => {
    // 'a' played the latest completed season but is on no current roster: they have left.
    const { current, past } = membersByLeague(seasons, [roster('PREMIER', ['b'])])
    expect(current).toEqual([{ tier: 'PREMIER', members: [expect.objectContaining({ memberId: 'b' })] }])
    expect(past.map((c) => c.memberId)).toEqual(['a'])
  })

  it('keeps tier order regardless of the order rosters arrive in', () => {
    const { current } = membersByLeague(seasons, [roster('NATIONAL', ['b']), roster('PREMIER', ['a'])])
    expect(current.map((g) => g.tier)).toEqual(['PREMIER', 'NATIONAL'])
  })

  it('falls back to latest-season grouping when Sleeper gives us nothing', () => {
    expect(membersByLeague(seasons, [])).toEqual(membersByLeague(seasons))
  })
})

describe('membersById', () => {
  it('covers everyone the directory shows, first-timers included', () => {
    const groups = membersByLeague(seasons, [
      { tier: 'PREMIER', year: '2025', leagueId: 'l', memberIds: ['a', 'newcomer'], claimed: 2, totalRosters: 2 },
    ])
    const byId = membersById(groups)
    expect([...byId.keys()].sort()).toEqual(['a', 'b', 'newcomer']) // b is in past
    expect(byId.get('newcomer')?.seasons).toBe(0)
  })
})

describe('a season that exists but has not been played', () => {
  // The season being played gets its data file the day its Sleeper leagues are created — teams and
  // divisions months ahead of week 1. It must be inert until there are games.
  const shell: SeasonData = {
    schemaVersion: 1, tier: 'PREMIER', year: '2026', era: 'sleeper', platformLeagueId: 'x',
    divisions: [{ id: 1, name: 'East' }],
    teams: [
      { memberId: 'a', record: { wins: 0, losses: 0, ties: 0 }, points: { for: 0, against: 0 }, promoted: false, relegated: false, divisionId: 1 },
      { memberId: 'b', record: { wins: 0, losses: 0, ties: 0 }, points: { for: 0, against: 0 }, promoted: false, relegated: false, divisionId: 1 },
    ],
    games: [],
  }

  it('adds nothing to anyone\'s career record', () => {
    const before = careerStats(seasons)
    const after = careerStats([...seasons, shell])
    for (const [id, c] of after) {
      expect({ id, seasons: c.seasons, premier: c.premierSeasons }).toEqual({
        id, seasons: before.get(id)!.seasons, premier: before.get(id)!.premierSeasons,
      })
    }
  })

  it('records no finish for it, so it cannot become a placement or a pennant', () => {
    const after = careerStats([...seasons, shell])
    expect([...after.values()].flatMap((c) => c.finishes).filter((f) => f.year === '2026')).toEqual([])
  })

  it('does not make everyone inactive by becoming the "latest" year', () => {
    // isActive is lastYear === latestYear; an unplayed 2026 must not move latestYear off 2024.
    const after = careerStats([...seasons, shell])
    expect(after.get('a')!.isActive).toBe(careerStats(seasons).get('a')!.isActive)
    expect(after.get('a')!.isActive).toBe(true)
  })

  it('awards no division pennant when every team is tied on nothing', () => {
    // All teams 0-0-0 and 0 points tie for first, so without a guard the whole league wins one.
    expect(divisionWinnerIds(shell).size).toBe(0)
  })
})

describe('activeMemberIds', () => {
  const played = (tier: Tier, year: string, ids: string[]) =>
    ({
      schemaVersion: 1, tier, year, era: 'sleeper', platformLeagueId: 'x',
      teams: ids.map((memberId) => ({ memberId, record: { wins: 1, losses: 0, ties: 0 }, points: { for: 1, against: 1 }, finalPlacement: 1, promoted: false, relegated: false })),
      games: [],
    }) as SeasonData

  it('is everyone in the latest season, whichever league they are in', () => {
    const seasons = [played('PREMIER', '2024', ['up', 'gone']), played('PREMIER', '2025', ['stay']), played('NATIONAL', '2025', ['up'])]
    expect(activeMemberIds(seasons)).toEqual(new Set(['stay', 'up']))
  })
})
