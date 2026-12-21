import type { BracketMatch, SeasonData } from '@/data/types'

/** The teams in a bracket. */
function bracketTeams(bracket: readonly BracketMatch[]): Set<number> {
  return new Set(bracket.flatMap((m) => m.rosterIds.filter((id): id is number => id !== null)))
}

/** The teams that made the playoffs (the winners bracket). */
export function playoffTeams(season: SeasonData): Set<number> {
  return bracketTeams(season.brackets.winners)
}

/** Places decided by a bracket's placement games, offset by the places above that bracket. */
function placesFrom(bracket: readonly BracketMatch[], offset: number, into: Map<number, number>): void {
  for (const m of bracket) {
    if (m.place === null || m.winner === null || m.loser === null) continue
    into.set(m.winner, offset + m.place)
    into.set(m.loser, offset + m.place + 1)
  }
}

/**
 * Each team's final place, 1-12, from Sleeper's two brackets. The winners bracket's placement
 * games decide 1st-6th (its final, third-place and fifth-place games); the consolation bracket's
 * decide the rest, from 7th down. Only placement games already played count, so mid-playoffs some
 * teams have no place yet.
 */
export function finalPlaces(season: SeasonData): Map<number, number> {
  const places = new Map<number, number>()
  placesFrom(season.brackets.winners, 0, places)
  placesFrom(season.brackets.consolation, bracketTeams(season.brackets.winners).size, places)
  return places
}

/** The season's champion's roster, once the final is played. */
export function championOf(season: SeasonData): number | null {
  return season.brackets.winners.find((m) => m.place === 1)?.winner ?? null
}

/** The final's loser, once it's played. */
export function runnerUpOf(season: SeasonData): number | null {
  return season.brackets.winners.find((m) => m.place === 1)?.loser ?? null
}
