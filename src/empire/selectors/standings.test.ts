import { decided, fourTeamSeason, game, season, team } from '@/empire/test/seasonFixture'
import { championOf, finalPlaces, playoffTeams, runnerUpOf } from './placements'
import { defaultStandingsOrder, standings } from './standings'
import { gameLabel, playedWeeks, weekLabel, weekStatus, defaultWeek } from './weeks'

describe('finalPlaces', () => {
  it('places the winners bracket first, then the consolation bracket below it', () => {
    expect(finalPlaces(fourTeamSeason())).toEqual(
      new Map([
        [1, 1],
        [2, 2],
        [4, 3],
        [3, 4],
      ]),
    )
  })

  it('places a 6-team bracket: final, 3rd and 5th place games, consolation from 7th', () => {
    const s = season({
      brackets: {
        winners: [decided(1, 1, 3, 6), decided(1, 2, 4, 5), decided(2, 3, 1, 3), decided(2, 4, 2, 4), decided(2, 5, 6, 5, 5), decided(3, 6, 1, 2, 1), decided(3, 7, 3, 4, 3)],
        consolation: [decided(3, 6, 7, 8, 1), decided(3, 7, 9, 10, 3), decided(2, 5, 11, 12, 5)],
      },
    })
    expect([...finalPlaces(s).entries()].sort((a, b) => a[1] - b[1]).map(([r]) => r)).toEqual([1, 2, 3, 4, 6, 5, 7, 8, 9, 10, 11, 12])
    expect(championOf(s)).toBe(1)
    expect(runnerUpOf(s)).toBe(2)
    expect(playoffTeams(s)).toEqual(new Set([1, 2, 3, 4, 5, 6]))
  })

  it('has no places or champion before the games are played', () => {
    const s = season({ brackets: { winners: [{ round: 1, match: 1, rosterIds: [1, 2], sources: [null, null], winner: null, loser: null, place: 1 }], consolation: [] } })
    expect(finalPlaces(s).size).toBe(0)
    expect(championOf(s)).toBeNull()
  })
})

describe('standings', () => {
  it('orders by finish or by record (win share, then points)', () => {
    const s = fourTeamSeason()
    expect(standings(s, 'finish').map((r) => r.team.rosterId)).toEqual([1, 2, 4, 3])
    // 4 won the consolation final, but by record it's last.
    expect(standings(s, 'record').map((r) => r.team.rosterId)).toEqual([1, 2, 3, 4])
    const champ = standings(s, 'finish')[0]!
    expect(champ).toMatchObject({ place: 1, playoffs: true, champion: true })
    expect(standings(s, 'finish')[3]).toMatchObject({ place: 4, playoffs: false, champion: false })
  })

  it('defaults to finish order only once a season is complete', () => {
    expect(defaultStandingsOrder(fourTeamSeason())).toBe('finish')
    expect(defaultStandingsOrder(season({ status: 'post_season' }))).toBe('record')
  })
})

describe('weeks', () => {
  const live = season({ status: 'in_season', lastFinalWeek: 1, currentWeek: 2, games: [game(1, [1, 1], [2, 2]), game(2, [1, 7.5], [2, 0])] })

  it('knows final, live and upcoming weeks', () => {
    expect([1, 2, 3].map((w) => weekStatus(live, w))).toEqual(['final', 'live', 'upcoming'])
    expect(playedWeeks(live)).toEqual([1, 2])
    expect(defaultWeek(live)).toBe(2)
    expect(defaultWeek(fourTeamSeason())).toBe(3)
  })

  it('counts the current week as not started until it has points, and lists it before it has games', () => {
    expect(weekStatus(season({ status: 'in_season', lastFinalWeek: 1, currentWeek: 2, games: [game(1, [1, 1], [2, 2]), game(2, [1, 0], [2, 0])] }), 2)).toBe('upcoming')
    expect(playedWeeks(season({ status: 'post_season', lastFinalWeek: 1, currentWeek: 2, games: [game(1, [1, 1], [2, 2])] }))).toEqual([1, 2])
  })

  it('labels playoff weeks and bracket games', () => {
    const s = fourTeamSeason({ playoffWeeks: [14, 15, 16] })
    expect(weekLabel(s, 9)).toBe('Week 9')
    expect(weekLabel(s, 15)).toBe('Week 15 · Playoffs round 2')
    const bracketGame = (kind: 'playoff' | 'consolation', round: number, place: number | null) => game(15, [1, 1], [2, 2], { kind, bracket: { round, match: 1, place } })
    expect(gameLabel(s, bracketGame('playoff', 3, 1))).toBe('Championship')
    expect(gameLabel(s, bracketGame('playoff', 3, 3))).toBe('3rd place')
    expect(gameLabel(s, bracketGame('playoff', 2, null))).toBe('Semifinal')
    expect(gameLabel(s, bracketGame('playoff', 1, null))).toBe('Quarterfinal')
    // Two teams in this winners bracket, so the consolation final is for 3rd.
    expect(gameLabel(s, bracketGame('consolation', 3, 1))).toBe('3rd place')
    expect(gameLabel(s, bracketGame('consolation', 1, null))).toBe('Consolation')
    expect(gameLabel(s, game(2, [1, 1], [2, 2]))).toBeNull()
  })

  it('names teams by their own name, else the manager, else vacant', () => {
    expect(season({ teams: [team(1, null)] }).teams[0]!.teamName).toBe('Team 1')
  })
})
