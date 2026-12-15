import type { Game, NflState, SeasonData } from '@/data'
import { playoffScope, toPlayoffWeeks, unfiledRegularWeeks, withUnfiledGames } from './livePlayoffs'

const IDS = { '2026': { PREMIER: 'p', MASTERS: 'm', NATIONAL: 'n' } }
const state = (week: number, seasonType: NflState['seasonType'] = 'regular', year = '2026'): NflState => ({ week, seasonType, year, seasonStartDate: '2026-09-09' })

describe('playoffScope', () => {
  it('is out of scope during the regular season and for a year with no league ids', () => {
    expect(playoffScope(undefined, IDS)).toBeUndefined()
    expect(playoffScope(state(14), IDS)).toBeUndefined()
    expect(playoffScope(state(15, 'regular', '2027'), IDS)).toBeUndefined()
    expect(playoffScope(state(1, 'pre'), IDS)).toBeUndefined()
  })

  it('reads week 15 as the one being played, with nothing done yet', () => {
    expect(playoffScope(state(15), IDS)).toEqual({ year: '2026', leagueIds: IDS['2026'], done: [], current: 15 })
  })

  it('counts earlier playoff weeks as done', () => {
    expect(playoffScope(state(17), IDS)).toMatchObject({ done: [15, 16], current: 17 })
  })

  it('has every playoff week done once Sleeper is past week 17 or into the NFL postseason', () => {
    expect(playoffScope(state(18), IDS)).toEqual({ year: '2026', leagueIds: IDS['2026'], done: [15, 16, 17] })
    expect(playoffScope(state(1, 'post'), IDS)).toMatchObject({ done: [15, 16, 17] })
  })
})

describe('toPlayoffWeeks', () => {
  it('groups points by week, the done weeks final', () => {
    const weeks = toPlayoffWeeks(
      [
        { week: 16, memberId: 'a', points: 12 },
        { week: 15, memberId: 'a', points: 101 },
        { week: 15, memberId: 'b', points: 99 },
      ],
      [15],
    )
    expect(weeks.map((w) => [w.week, w.final, Object.fromEntries(w.points)])).toEqual([
      [15, true, { a: 101, b: 99 }],
      [16, false, { a: 12 }],
    ])
  })
})

const game = (week: number): Game => ({ week, isPlayoff: false, participants: [{ memberId: 'a', score: 1 }, { memberId: 'b', score: 2 }] })
const season = (weeks: number[]): SeasonData =>
  ({ schemaVersion: 1, tier: 'PREMIER', year: '2026', era: 'sleeper', platformLeagueId: 'p', teams: [], games: weeks.map(game) }) as SeasonData

describe('unfiledRegularWeeks / withUnfiledGames', () => {
  const through13 = season(Array.from({ length: 13 }, (_, i) => i + 1))

  it("finds the regular-season week the file doesn't have yet", () => {
    expect(unfiledRegularWeeks(through13)).toEqual([14])
    expect(unfiledRegularWeeks(season(Array.from({ length: 14 }, (_, i) => i + 1)))).toEqual([])
  })

  it('adds only games for the unfiled weeks', () => {
    const topped = withUnfiledGames(through13, [game(13), game(14), { ...game(15), isPlayoff: true }])
    expect(topped.games.map((g) => g.week).filter((w) => w >= 13)).toEqual([13, 14])
    expect(withUnfiledGames(through13, [game(13)])).toBe(through13)
  })
})
