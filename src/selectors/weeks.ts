import type { Game, SeasonData } from '@/data/types'
import { playoffTeams } from './placements'
import { ordinal } from '@/lib/format'

export type WeekStatus = 'final' | 'live' | 'upcoming'

export function weekStatus(season: SeasonData, week: number): WeekStatus {
  if (week <= season.lastFinalWeek) return 'final'
  return week === season.currentWeek ? 'live' : 'upcoming'
}

/** The weeks there are games for so far, oldest first. */
export function playedWeeks(season: SeasonData): number[] {
  return [...new Set(season.games.map((g) => g.week))].sort((a, b) => a - b)
}

/** The week a season opens on: the one being played, else the last one. */
export function defaultWeek(season: SeasonData): number {
  return season.currentWeek ?? playedWeeks(season).at(-1) ?? 1
}

export const isPlayoffWeek = (season: SeasonData, week: number) => season.playoffWeeks.includes(week)

/** "Week 9", or "Week 15 · Playoffs round 1". */
export function weekLabel(season: SeasonData, week: number): string {
  const round = season.playoffWeeks.indexOf(week)
  return round === -1 ? `Week ${week}` : `Week ${week} · Playoffs round ${round + 1}`
}

export function gamesInWeek(season: SeasonData, week: number): Game[] {
  return season.games.filter((g) => g.week === week)
}

function winnersRoundName(rounds: number, round: number): string {
  const fromEnd = rounds - round
  return fromEnd === 1 ? 'Semifinal' : fromEnd === 2 ? 'Quarterfinal' : `Round ${round}`
}

/**
 * What a bracket game is for: "Championship", "3rd place", "Semifinal"; the consolation bracket's
 * placement games decide 7th and down. Null for a regular-season game.
 */
export function gameLabel(season: SeasonData, game: Game): string | null {
  if (!game.bracket) return null
  const { place, round } = game.bracket
  if (game.kind === 'playoff') {
    if (place === 1) return 'Championship'
    return place !== null ? `${ordinal(place)} place` : winnersRoundName(season.playoffWeeks.length, round)
  }
  return place !== null ? `${ordinal(playoffTeams(season).size + place)} place` : 'Consolation'
}
