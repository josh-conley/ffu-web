import type { SeasonData } from '@/data'
import { buildRecordBook, teamGameRecords } from './records'
import type { CupGame } from './cupHistory'

const ALL = new Set(['regular', 'postseason', 'cup'] as const)

// Synthetic season with hand-picked scores so every leaderboard's ordering is checkable.
const season: SeasonData = {
  schemaVersion: 1,
  tier: 'PREMIER',
  year: '2024',
  era: 'sleeper',
  platformLeagueId: 'x',
  teams: [],
  games: [
    { week: 1, isPlayoff: false, participants: [{ memberId: 'a', score: 200 }, { memberId: 'b', score: 50 }] }, // blowout 150, combined 250
    { week: 2, isPlayoff: false, participants: [{ memberId: 'c', score: 101 }, { memberId: 'd', score: 100 }] }, // closest 1, combined 201
    { week: 3, isPlayoff: true, round: 'Championship', participants: [{ memberId: 'a', score: 120 }, { memberId: 'c', score: 120 }] }, // tie, combined 240
  ],
}

describe('buildRecordBook', () => {
  // Every type, so the Championship tie is in: the regular season alone is covered below.
  const book = buildRecordBook([season], { types: ALL })

  it('ranks highest and lowest single-team games', () => {
    expect(book.highestGames[0]).toMatchObject({ memberId: 'a', score: 200 })
    expect(book.lowestGames[0]).toMatchObject({ memberId: 'b', score: 50 })
  })

  it('counts the regular season alone by default', () => {
    const regular = buildRecordBook([season])
    expect(regular.closestGames.map((m) => m.margin)).toEqual([1, 150]) // no Championship tie
    expect(regular.highestGames.every((r) => r.type === 'regular')).toBe(true)
  })

  it("adds Cup games, a team's one score per week showing once on a single-game list", () => {
    const cup: CupGame = { year: '2024', round: 'Round of 36', week: 1, a: { ffuId: 'a', tier: 'PREMIER', score: 200 }, b: { ffuId: 'z', tier: 'NATIONAL', score: 60 } }
    const withCup = buildRecordBook([season], { types: new Set(['regular', 'cup']), cups: [cup] })
    expect(withCup.highestGames.filter((r) => r.memberId === 'a' && r.score === 200)).toHaveLength(1)
    expect(withCup.highestGames[0]?.type).toBe('regular') // the league game is kept
    expect(withCup.biggestBlowouts.map((m) => [m.type, m.margin])).toEqual([
      ['regular', 150],
      ['cup', 140],
      ['regular', 1],
    ])
    expect(withCup.biggestBlowouts[1]?.tiers).toEqual(['PREMIER', 'NATIONAL'])
  })

  it('ranks the highest scores in a loss, a tie not counting as one', () => {
    expect(book.highestInLoss.map((r) => [r.memberId, r.score])).toEqual([
      ['d', 100],
      ['b', 50],
    ])
  })

  it("ranks each team's floor (its lowest score of a finished regular season), one per team-season", () => {
    const weeks = Array.from({ length: 14 }, (_, i) => i + 1)
    const full: SeasonData = {
      ...season,
      year: '2025',
      games: weeks.flatMap((w) => [
        { week: w, isPlayoff: false, participants: [{ memberId: 'a', score: 100 + w }, { memberId: 'b', score: 90 }] },
        { week: w, isPlayoff: false, participants: [{ memberId: 'c', score: 80 + w }, { memberId: 'd', score: 150 - w }] },
      ]),
    }
    // `season` (2024) has only three weeks, so its floors don't count; with the regular season
    // off there are none.
    expect(buildRecordBook([season, full], { types: new Set(['postseason']) }).highestFloors).toEqual([])
    expect(buildRecordBook([season, full]).highestFloors.map((r) => [r.memberId, r.score, r.week])).toEqual([
      ['d', 136, 14],
      ['a', 101, 1],
      ['b', 90, 1],
      ['c', 81, 1],
    ])
  })

  it('ranks biggest blowout and closest game (tie is closest)', () => {
    expect(book.biggestBlowouts[0]).toMatchObject({ margin: 150, winnerId: 'a' })
    expect(book.closestGames[0]).toMatchObject({ margin: 0, winnerId: null }) // the tie
    expect(book.closestGames[1]?.margin).toBe(1)
  })

  it('ranks highest and lowest combined matchups', () => {
    expect(book.highestCombined[0]?.combined).toBe(250)
    expect(book.lowestCombined[0]?.combined).toBe(201)
  })

  it('carries context (year/tier/week/round/opponent)', () => {
    const top = book.highestGames[0]
    expect(top).toMatchObject({ year: '2024', tier: 'PREMIER', week: 1, type: 'regular', opponentId: 'b' })
    expect(book.biggestBlowouts.find((m) => m.type === 'postseason')?.round).toBe('Championship')
  })

  it('caps each list when a limit is given', () => {
    expect(buildRecordBook([season], { limit: 1 }).highestGames).toHaveLength(1)
  })

  it('emits two team-game records per game', () => {
    expect(teamGameRecords([season], ALL)).toHaveLength(season.games.length * 2)
  })
})
