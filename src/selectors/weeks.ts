import type { Game, SeasonData } from '@/data/types'
import { playoffTeams } from './placements'
import { consolationFormat } from './seeds'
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
 * What a bracket match is for, played or not: "Championship", "3rd place", "Semifinal"; the losers
 * bracket's placement matches are named for the places they decide (see consolationLabel).
 */
export function bracketLabel(season: SeasonData, kind: 'playoff' | 'consolation', round: number, place: number | null): string {
  if (kind === 'consolation') return consolationLabel(season, place)
  if (place === 1) return 'Championship'
  return place !== null ? `${ordinal(place)} place` : winnersRoundName(season.playoffWeeks.length, round)
}

/** A game's bracket label; null for a regular-season game. */
export function gameLabel(season: SeasonData, game: Game): string | null {
  return game.bracket && game.kind !== 'regular' ? bracketLabel(season, game.kind, game.bracket.round, game.bracket.place) : null
}

/** A losers-bracket match: named for the place it decides, the toilet bowl's final for the 12th it decides. */
function consolationLabel(season: SeasonData, place: number | null): string {
  if (consolationFormat(season) === 'toilet_bowl') {
    if (place === null) return 'Toilet Bowl'
    return place === 1 ? 'Toilet Bowl final (12th place)' : `${ordinal(season.teams.length - place)} place`
  }
  return place !== null ? `${ordinal(playoffTeams(season).size + place)} place` : 'Consolation'
}
