import { LEAGUE_TEAM_NAMES, MANAGERS, getManager, type Manager } from '@/empire/config'
import type { SeasonData, SeasonTeam } from '@/empire/data/types'

// How the site names people and teams (DECISIONS 2026-12-21, "Team names across the board"). A
// team is named by its team name THAT season, everywhere a team appears; one that had none goes by
// its manager's Sleeper name, as Sleeper itself shows it. People (the member pages, head-to-head,
// lineage) are named by `managerName`: a person has had several team names, so none can stand for them.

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

/** What the team was called that season: Sleeper's name, else one the league supplied, else null. */
export function seasonTeamName(year: string, team: Pick<SeasonTeam, 'rosterId' | 'teamName'>): string | null {
  return team.teamName ?? LEAGUE_TEAM_NAMES[year]?.[team.rosterId] ?? null
}

/**
 * A team as the site names it: its name that season, else (no name set, or lost) its manager's
 * Sleeper name, which is what Sleeper shows for such a team. `managerId` overrides who that is, for
 * a draft made before a team changed hands.
 */
export function teamLabel(year: string, team: SeasonTeam, managerId: string | null = team.managerId): string {
  return seasonTeamName(year, team) ?? (managerId ? sleeperName(managerId) : undefined) ?? team.ownerName ?? 'Vacant'
}

/**
 * The username to show beside a team's name: its manager's Sleeper name, unless the label already
 * is that (a team with no name of its own). Null for a vacant or unregistered team.
 */
export function teamUsername(year: string, team: SeasonTeam, managerId: string | null = team.managerId): string | null {
  const username = managerId ? sleeperName(managerId) : undefined
  return username && username !== teamLabel(year, team, managerId) ? username : null
}

/** "Ham Steamers (JoshC94)": a team as plain text, for places that can't hold markup (a select's options). */
export function teamWithUsername(year: string, team: SeasonTeam): string {
  const username = teamUsername(year, team)
  return username ? `${teamLabel(year, team)} (${username})` : teamLabel(year, team)
}

/** A roster's team label in a season. */
export function rosterName(season: SeasonData, rosterId: number): string {
  const team = season.teams.find((t) => t.rosterId === rosterId)
  return team ? teamLabel(season.year, team) : `Roster ${rosterId}`
}
