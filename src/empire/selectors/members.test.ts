import { fourTeamSeason, game, team } from '@/empire/test/seasonFixture'
import { headToHead } from './headToHead'
import { franchises } from './franchises'
import { latestTeamNames, managerCareers, teamLineages } from './members'
import { displayName, managerName, rosterName, seasonTeamName, sleeperName, teamLabel } from './names'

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
    expect(a).toMatchObject({ record: { wins: 8, losses: 0, ties: 0 }, h2h: { wins: 4, losses: 0, ties: 0 }, pointsFor: 460, titles: 2, runnerUps: 0, playoffApps: 2, bestFinish: 1, teams: [{ rosterId: 1, name: 'Team 1', years: ['2024', '2025'] }] })
    expect(a.seasons.map((s) => s.year)).toEqual(['2024', '2025'])
    expect(careers[1]).toMatchObject({ titles: 0, runnerUps: 2, bestFinish: 2 })
  })

  it('skips vacant team-seasons', () => {
    const vacant = fourTeamSeason({ teams: [team(1, null), ...fourTeamSeason().teams.slice(1)] })
    expect(managerCareers([vacant]).map((c) => c.managerId)).toEqual(['b', 'c', 'd'])
  })
})

describe('teamLineages', () => {
  it("runs consecutive seasons of one manager together, naming the team by its latest name", () => {
    const renamed = fourTeamSeason({ year: '2025', teams: [team(1, 'a', { teamName: 'New Name' }), ...y2025.teams.slice(1)] })
    const lineages = teamLineages([y2024, renamed])
    expect(lineages[0]).toEqual({ rosterId: 1, name: 'New Name', tenures: [{ managerId: 'a', firstYear: '2024', lastYear: '2025', teamNames: [{ name: 'Team 1', years: ['2024'] }, { name: 'New Name', years: ['2025'] }] }] })
    expect(lineages[3]!.tenures).toEqual([
      { managerId: 'd', firstYear: '2024', lastYear: '2024', teamNames: [{ name: 'Team 4', years: ['2024'] }] },
      { managerId: 'e', firstYear: '2025', lastYear: '2025', teamNames: [{ name: 'Team 4', years: ['2025'] }] },
    ])
    expect(latestTeamNames([y2024, renamed]).get(1)).toBe('New Name')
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
  it('names a manager by first name, from config', () => {
    expect(managerName('joshc94')).toBe('Josh')
    expect(sleeperName('joshc94')).toBe('JoshC94')
  })

  it('adds the last initial only when two managers share a first name', () => {
    expect(managerName('tboiz')).toBe('Tyler S.')
    expect(managerName('tcooldagoat')).toBe('Tyler C.')
    // ffu-web knows Derek's initial, but no other Derek has played here.
    expect(managerName('dmandre161')).toBe('Derek')
    expect(displayName({ id: 'x', firstName: 'Josh', lastInitial: 'C', sleeperName: 'x', sleeperUserIds: [] })).toBe('Josh')
  })

  it('falls back to the Sleeper name, then the owner Sleeper listed, then vacant', () => {
    expect(managerName('bauers')).toBe('BauerS')
    expect(managerName(null, { ownerName: 'Newbie' })).toBe('Newbie')
    expect(managerName(null)).toBe('Vacant')
  })

  it("names a team by its name that season, else its manager's Sleeper name, as Sleeper does", () => {
    const s = fourTeamSeason({ year: '2019', teams: [team(1, 'joshc94', { teamName: 'Ham Steamers' }), team(2, 'jacamart', { teamName: null }), team(7, 'dakoons86', { teamName: null }), team(8, null, { teamName: null })] })
    expect(rosterName(s, 1)).toBe('Ham Steamers')
    expect(rosterName(s, 2)).toBe('Jacamart')
    // Lost from Sleeper, supplied by the league.
    expect(rosterName(s, 7)).toBe('Professional Fun Raisers')
    expect(rosterName(s, 8)).toBe('Vacant')
    expect(rosterName(s, 9)).toBe('Roster 9')
    // A draft made before the team changed hands names it by the drafter.
    expect(teamLabel('2019', s.teams[1]!, 'cartermcc')).toBe('CarterMcC')
  })

  it("takes Sleeper's team name, else the league's, else none", () => {
    expect(seasonTeamName('2025', { rosterId: 3, teamName: 'Ham Steamers' })).toBe('Ham Steamers')
    expect(seasonTeamName('2019', { rosterId: 7, teamName: null })).toBe('Professional Fun Raisers')
    expect(seasonTeamName('2019', { rosterId: 6, teamName: null })).toBeNull()
  })
})

describe('franchises', () => {
  it('keys the league by roster: its name now, managers in order, former names, record and titles', () => {
    const renamed = fourTeamSeason({ year: '2025', teams: [team(1, 'a', { teamName: 'New Name', record: { wins: 3, losses: 1, ties: 0 } }), ...y2025.teams.slice(1)] })
    const list = franchises([y2024, renamed])
    expect(list.map((f) => f.name)).toEqual(['New Name', 'Team 2', 'Team 3', 'Team 4'])
    const one = list[0]!
    expect(one).toMatchObject({ rosterId: 1, formerNames: [{ name: 'Team 1', years: ['2024'] }], record: { wins: 7, losses: 1, ties: 0 }, titles: ['2024', '2025'], playoffApps: 2 })
    expect(list[3]!.managers.map((m) => m.managerId)).toEqual(['d', 'e'])
  })
})
