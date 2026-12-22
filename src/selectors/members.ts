import { MANAGERS } from '@/config'
import type { SeasonData, SeasonTeam, TeamRecord } from '@/data/types'
import { addRecords } from './records'
import { managerName, seasonTeamName, sleeperName, teamLabel } from './names'
import { standings } from './standings'

/** One season of a manager's career, with what the season's data derives for their team. */
export interface ManagerSeason {
  year: string
  season: SeasonData
  team: SeasonTeam
  h2h: TeamRecord
  median: TeamRecord
  place: number | null
  playoffs: boolean
  champion: boolean
}

export interface ManagerCareer {
  managerId: string
  name: string
  /** Their Sleeper display name, which members know each other by too. */
  sleeperName: string
  /** Their team's name in their latest season (see teamLabel): their current team, or a former member's last. */
  latestTeamName: string
  /** Oldest first. */
  seasons: ManagerSeason[]
  firstYear: string
  lastYear: string
  /** Manages a team in the latest season. */
  active: boolean
  /** Sleeper's totals, summed (median games included). */
  record: TeamRecord
  h2h: TeamRecord
  pointsFor: number
  pointsAgainst: number
  titles: number
  runnerUps: number
  playoffApps: number
  bestFinish: number | null
  /** The teams they've run, by each team's latest name, with the seasons they ran it. */
  teams: { rosterId: number; name: string; years: string[] }[]
  /** Every team name they've used, in order of first use, with its seasons. */
  teamNames: { name: string; years: string[] }[]
}

/** The teams a manager ran, in order of first season, each with its latest name and their seasons on it. */
function teamsRun(list: readonly ManagerSeason[], names: ReadonlyMap<number, string>): ManagerCareer['teams'] {
  const byRoster = new Map<number, string[]>()
  for (const s of list) byRoster.set(s.team.rosterId, [...(byRoster.get(s.team.rosterId) ?? []), s.year])
  return [...byRoster].map(([rosterId, years]) => ({ rosterId, name: names.get(rosterId) ?? `Roster ${rosterId}`, years }))
}

/** A manager's team names, each with the seasons it was used (seasons with no name are skipped). */
function teamNamesOf(list: readonly ManagerSeason[]): ManagerCareer['teamNames'] {
  const byName = new Map<string, string[]>()
  for (const s of list) {
    const name = seasonTeamName(s.year, s.team)
    if (name) byName.set(name, [...(byName.get(name) ?? []), s.year])
  }
  return [...byName].map(([name, years]) => ({ name, years }))
}

const ZERO: TeamRecord = { wins: 0, losses: 0, ties: 0 }

/** Every team-season with a known manager, grouped by manager. */
function seasonsByManager(seasons: readonly SeasonData[]): Map<string, ManagerSeason[]> {
  const out = new Map<string, ManagerSeason[]>()
  for (const season of [...seasons].sort((a, b) => a.year.localeCompare(b.year))) {
    for (const row of standings(season, 'record')) {
      const id = row.team.managerId
      if (!id) continue
      const entry = { year: season.year, season, team: row.team, h2h: row.results.h2h, median: row.results.median, place: row.place, playoffs: row.playoffs, champion: row.champion }
      out.set(id, [...(out.get(id) ?? []), entry])
    }
  }
  return out
}

function career(managerId: string, list: ManagerSeason[], latestYear: string, names: ReadonlyMap<number, string>): ManagerCareer {
  const places = list.map((s) => s.place).filter((p): p is number => p !== null)
  return {
    managerId,
    name: managerName(managerId),
    sleeperName: sleeperName(managerId) ?? managerId,
    latestTeamName: teamLabel(list.at(-1)!.year, list.at(-1)!.team),
    seasons: list,
    firstYear: list[0]!.year,
    lastYear: list.at(-1)!.year,
    active: list.at(-1)!.year === latestYear,
    record: list.reduce((r, s) => addRecords(r, s.team.record), ZERO),
    h2h: list.reduce((r, s) => addRecords(r, s.h2h), ZERO),
    pointsFor: list.reduce((sum, s) => sum + s.team.pointsFor, 0),
    pointsAgainst: list.reduce((sum, s) => sum + s.team.pointsAgainst, 0),
    titles: list.filter((s) => s.champion).length,
    runnerUps: list.filter((s) => s.place === 2).length,
    playoffApps: list.filter((s) => s.playoffs).length,
    bestFinish: places.length > 0 ? Math.min(...places) : null,
    teams: teamsRun(list, names),
    teamNames: teamNamesOf(list),
  }
}

/**
 * Every manager's career across the given seasons, in config order (order of first appearance).
 * Derived each time from the seasons, never stored: who managed when is whatever the data says.
 */
export function managerCareers(seasons: readonly SeasonData[]): ManagerCareer[] {
  const byManager = seasonsByManager(seasons)
  const latestYear = seasons.reduce((max, s) => (s.year > max ? s.year : max), '')
  const names = latestTeamNames(seasons)
  const order = new Map(MANAGERS.map((m, i) => [m.id, i]))
  return [...byManager.entries()]
    .map(([id, list]) => career(id, list, latestYear, names))
    .sort((a, b) => a.firstYear.localeCompare(b.firstYear) || (order.get(a.managerId) ?? 99) - (order.get(b.managerId) ?? 99))
}

export interface Tenure {
  managerId: string | null
  firstYear: string
  lastYear: string
  /** The names the team had during this run (its own, or the league's), each with its seasons. */
  teamNames: { name: string; years: string[] }[]
}

/** A team (a roster, which keeps its players from season to season) and who has run it. */
export interface TeamLineage {
  rosterId: number
  /** What the team is called now: its name in the latest season (see teamLabel). */
  name: string
  /** Successive runs of one manager, oldest first. */
  tenures: Tenure[]
}

const byYear = (seasons: readonly SeasonData[]) => [...seasons].sort((a, b) => a.year.localeCompare(b.year))

/** Each roster's name in the latest season: how the site refers to a team across seasons. */
export function latestTeamNames(seasons: readonly SeasonData[]): Map<number, string> {
  const latest = byYear(seasons).at(-1)
  return new Map(latest?.teams.map((t) => [t.rosterId, teamLabel(latest.year, t)]) ?? [])
}

/** Adds a season to a list of names-with-seasons (nothing for a season with no name). */
function addName(names: Tenure['teamNames'], name: string | null, year: string): void {
  if (!name) return
  const entry = names.find((n) => n.name === name)
  if (entry) entry.years.push(year)
  else names.push({ name, years: [year] })
}

/** Who has run each team, season by season, as runs of consecutive seasons. */
export function teamLineages(seasons: readonly SeasonData[]): TeamLineage[] {
  const byRoster = new Map<number, Tenure[]>()
  for (const season of byYear(seasons)) {
    for (const team of season.teams) {
      const tenures = byRoster.get(team.rosterId) ?? []
      const last = tenures.at(-1)
      const run = last && last.managerId === team.managerId ? last : { managerId: team.managerId, firstYear: season.year, lastYear: season.year, teamNames: [] }
      if (run !== last) tenures.push(run)
      run.lastYear = season.year
      addName(run.teamNames, seasonTeamName(season.year, team), season.year)
      byRoster.set(team.rosterId, tenures)
    }
  }
  const names = latestTeamNames(seasons)
  return [...byRoster.entries()].sort((a, b) => a[0] - b[0]).map(([rosterId, tenures]) => ({ rosterId, name: names.get(rosterId) ?? `Roster ${rosterId}`, tenures }))
}
