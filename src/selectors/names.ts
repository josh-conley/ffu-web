import { getManager } from '@/config'
import type { SeasonData, SeasonTeam } from '@/data/types'

/** A manager's display name: config's, else (a live owner not in config yet) their Sleeper name. */
export function managerName(managerId: string | null, team?: Pick<SeasonTeam, 'ownerName'>): string {
  if (managerId) return getManager(managerId)?.name ?? managerId
  return team?.ownerName ?? 'Vacant'
}

/** What a team was called that season: the name its manager set, else (like Sleeper) the manager. */
export function teamName(team: SeasonTeam): string {
  return team.teamName ?? managerName(team.managerId, team)
}

/** A season's team for a roster; throws for a roster the season doesn't have (a data bug). */
export function teamOf(season: SeasonData, rosterId: number): SeasonTeam {
  const team = season.teams.find((t) => t.rosterId === rosterId)
  if (!team) throw new Error(`${season.year} has no roster ${rosterId}`)
  return team
}
