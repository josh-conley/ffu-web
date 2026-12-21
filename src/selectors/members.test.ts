import { fourTeamSeason, game, team } from '@/test/seasonFixture'
import { headToHead } from './headToHead'
import { franchiseLineages, managerCareers } from './members'
import { managerName, teamName } from './names'

// Two seasons: in 2025 manager "e" takes over roster 4 from "d", and "a" wins again.
const y2024 = fourTeamSeason()
const y2025 = fourTeamSeason({ year: '2025', teams: [...fourTeamSeason().teams.slice(0, 3), team(4, 'e', { record: { wins: 0, losses: 4, ties: 0 }, pointsFor: 150 })] })

describe('managerCareers', () => {
  const careers = managerCareers([y2025, y2024])

  it('lists every manager once, by first season', () => {
    expect(careers.map((c) => [c.managerId, c.firstYear, c.lastYear, c.active])).toEqual([
      ['a', '2024', '2025', true],
      ['b', '2024', '2025', true],
      ['c', '2024', '2025', true],
      ['d', '2024', '2024', false],
      ['e', '2025', '2025', true],
    ])
  })

  it('totals a career from its seasons', () => {
    const a = careers[0]!
    expect(a).toMatchObject({ record: { wins: 8, losses: 0, ties: 0 }, h2h: { wins: 4, losses: 0, ties: 0 }, pointsFor: 460, titles: 2, runnerUps: 0, playoffApps: 2, bestFinish: 1, rosterIds: [1] })
    expect(a.seasons.map((s) => s.year)).toEqual(['2024', '2025'])
    expect(careers[1]).toMatchObject({ titles: 0, runnerUps: 2, bestFinish: 2 })
  })

  it('skips vacant team-seasons', () => {
    const vacant = fourTeamSeason({ teams: [team(1, null), ...fourTeamSeason().teams.slice(1)] })
    expect(managerCareers([vacant]).map((c) => c.managerId)).toEqual(['b', 'c', 'd'])
  })
})

describe('franchiseLineages', () => {
  it('runs consecutive seasons of one manager together', () => {
    const lineages = franchiseLineages([y2024, y2025])
    expect(lineages[0]).toEqual({ rosterId: 1, tenures: [{ managerId: 'a', firstYear: '2024', lastYear: '2025' }] })
    expect(lineages[3]!.tenures).toEqual([
      { managerId: 'd', firstYear: '2024', lastYear: '2024' },
      { managerId: 'e', firstYear: '2025', lastYear: '2025' },
    ])
  })
})

describe('headToHead', () => {
  it('counts games by who ran each team at the time, playoffs included', () => {
    const rows = headToHead([y2024, y2025], 'b')
    const vsA = rows.find((r) => r.opponentId === 'a')!
    // Week 1 and the final, both seasons: four losses, two of them in the playoffs.
    expect(vsA).toEqual({ opponentId: 'a', record: { wins: 0, losses: 4, ties: 0 }, playoffs: { wins: 0, losses: 2, ties: 0 }, pointsFor: 450, pointsAgainst: 500 })
    expect(rows.find((r) => r.opponentId === 'd')!.record).toEqual({ wins: 1, losses: 0, ties: 0 })
    expect(rows.find((r) => r.opponentId === 'e')!.record).toEqual({ wins: 1, losses: 0, ties: 0 })
  })

  it('ignores a week still being played', () => {
    const live = fourTeamSeason({ status: 'in_season', lastFinalWeek: 0, currentWeek: 1, games: [game(1, [1, 50], [2, 10])] })
    expect(headToHead([live], 'a')).toEqual([])
  })
})

describe('names', () => {
  it("falls back from team name to manager, and from config to the owner's Sleeper name", () => {
    expect(managerName('joshc94')).toBe('JoshC94')
    expect(managerName(null, { ownerName: 'Newbie' })).toBe('Newbie')
    expect(managerName(null)).toBe('Vacant')
    expect(teamName(team(3, 'joshc94', { teamName: null }))).toBe('JoshC94')
    expect(teamName(team(3, 'joshc94', { teamName: 'Ham Steamers' }))).toBe('Ham Steamers')
  })
})
