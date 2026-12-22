import type { LineupPlayer, SeasonLineups, TeamLineup } from '@/empire/data/types'

export function lineupFor(lineups: SeasonLineups, week: number, rosterId: number): TeamLineup | undefined {
  return lineups.weeks.find((w) => w.week === week)?.teams.find((t) => t.rosterId === rosterId)
}

/** The bench, best scorers first (ties by id, so the order is stable). */
export function benchByPoints(lineup: TeamLineup): LineupPlayer[] {
  return [...lineup.bench].sort((a, b) => b.points - a.points || (a.playerId ?? '').localeCompare(b.playerId ?? ''))
}

/** Every player id in a set of lineups, for asking the provider for their names. */
export function lineupPlayerIds(lineups: readonly TeamLineup[]): string[] {
  return [...new Set(lineups.flatMap((l) => [...l.starters, ...l.bench].map((p) => p.playerId).filter((id): id is string => id !== null)))]
}
