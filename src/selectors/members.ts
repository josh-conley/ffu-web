import { MANAGERS } from '@/config'
import type { SeasonData, SeasonTeam, TeamRecord } from '@/data/types'
import { addRecords } from './records'
import { managerName, seasonTeamName, sleeperName } from './names'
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
  /** The rosters they've run, in order of first season. */
  rosterIds: number[]
  /** Every team name they've used, in order of first use, with its seasons. */
  teamNames: { name: string; years: string[] }[]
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

function career(managerId: string, list: ManagerSeason[], latestYear: string): ManagerCareer {
  const places = list.map((s) => s.place).filter((p): p is number => p !== null)
  return {
    managerId,
    name: managerName(managerId),
    sleeperName: sleeperName(managerId) ?? managerId,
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
    rosterIds: [...new Set(list.map((s) => s.team.rosterId))],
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
  const order = new Map(MANAGERS.map((m, i) => [m.id, i]))
  return [...byManager.entries()]
    .map(([id, list]) => career(id, list, latestYear))
    .sort((a, b) => a.firstYear.localeCompare(b.firstYear) || (order.get(a.managerId) ?? 99) - (order.get(b.managerId) ?? 99))
}

export interface Tenure {
  managerId: string | null
  firstYear: string
  lastYear: string
}

export interface FranchiseLineage {
  rosterId: number
  /** Successive runs of one manager, oldest first. */
  tenures: Tenure[]
}

/** Who has run each roster, season by season, as runs of consecutive seasons. */
export function franchiseLineages(seasons: readonly SeasonData[]): FranchiseLineage[] {
  const byRoster = new Map<number, Tenure[]>()
  for (const season of [...seasons].sort((a, b) => a.year.localeCompare(b.year))) {
    for (const team of season.teams) {
      const tenures = byRoster.get(team.rosterId) ?? []
      const last = tenures.at(-1)
      if (last && last.managerId === team.managerId) last.lastYear = season.year
      else tenures.push({ managerId: team.managerId, firstYear: season.year, lastYear: season.year })
      byRoster.set(team.rosterId, tenures)
    }
  }
  return [...byRoster.entries()].sort((a, b) => a[0] - b[0]).map(([rosterId, tenures]) => ({ rosterId, tenures }))
}
