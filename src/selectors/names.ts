import { LEAGUE_TEAM_NAMES, MANAGERS, getManager, type Manager } from '@/config'
import type { SeasonData, SeasonTeam } from '@/data/types'

// How the site names people and teams. One rule everywhere (DECISIONS 2026-12-21, "One name per
// person"): a team is named by its manager, because team names change from season to season and a
// mix of the two across pages read as different teams. A season's team name is shown only where a
// page is explicitly about that season (the Team name columns).

/** First names more than one manager shares; those get their last initial. */
const SHARED_FIRST_NAMES = (() => {
  const counts = new Map<string, number>()
  for (const m of MANAGERS) if (m.firstName) counts.set(m.firstName, (counts.get(m.firstName) ?? 0) + 1)
  return new Set([...counts].filter(([, n]) => n > 1).map(([name]) => name))
})()

/** "Josh", "Tyler S." when another Tyler has played, or the Sleeper name while no first name is known. */
export function displayName(m: Manager): string {
  if (!m.firstName) return m.sleeperName
  return SHARED_FIRST_NAMES.has(m.firstName) && m.lastInitial ? `${m.firstName} ${m.lastInitial}.` : m.firstName
}

/** A manager's name; a live owner not in config yet goes by their Sleeper name, a vacant team by "Vacant". */
export function managerName(managerId: string | null, team?: Pick<SeasonTeam, 'ownerName'>): string {
  const manager = managerId ? getManager(managerId) : undefined
  if (manager) return displayName(manager)
  return managerId ?? team?.ownerName ?? 'Vacant'
}

/** Their Sleeper display name, for a member's page. */
export function sleeperName(managerId: string): string | undefined {
  return getManager(managerId)?.sleeperName
}

/** A season's team for a roster; throws for a roster the season doesn't have (a data bug). */
export function teamOf(season: SeasonData, rosterId: number): SeasonTeam {
  const team = season.teams.find((t) => t.rosterId === rosterId)
  if (!team) throw new Error(`${season.year} has no roster ${rosterId}`)
  return team
}

/** A roster in a season, named the one way the site names a team: by who ran it. */
export function rosterName(season: SeasonData, rosterId: number): string {
  const team = season.teams.find((t) => t.rosterId === rosterId)
  return team ? managerName(team.managerId, team) : `Roster ${rosterId}`
}

/** What the team was called that season: Sleeper's name, else one the league supplied, else null. */
export function seasonTeamName(year: string, team: Pick<SeasonTeam, 'rosterId' | 'teamName'>): string | null {
  return team.teamName ?? LEAGUE_TEAM_NAMES[year]?.[team.rosterId] ?? null
}
