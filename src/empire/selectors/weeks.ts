import type { Game, SeasonData } from '@/empire/data/types'
import { playoffTeams } from './placements'
import { bracketFixtures } from './playedBrackets'
import { consolationFormat } from './seeds'
import { ordinal } from '@/empire/lib/format'

export type WeekStatus = 'final' | 'live' | 'upcoming'

/**
 * Final once Sleeper has final scores; live while it's the current week and points are coming in;
 * upcoming before that (a current week with no points yet has nothing to be live about).
 */
export function weekStatus(season: SeasonData, week: number): WeekStatus {
  if (week <= season.lastFinalWeek) return 'final'
  if (week !== season.currentWeek) return 'upcoming'
  return season.games.some((g) => g.week === week && g.sides.some((s) => s.points > 0)) ? 'live' : 'upcoming'
}

/** The weeks there are games for so far, and the week being played (even before Sleeper schedules it), oldest first. */
export function playedWeeks(season: SeasonData): number[] {
  const weeks = new Set(season.games.map((g) => g.week))
  if (season.currentWeek !== null) weeks.add(season.currentWeek)
  return [...weeks].sort((a, b) => a - b)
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

/** A week's games: Sleeper's, or for a playoff round it hasn't scheduled yet, the bracket's (0-0). */
export function gamesInWeek(season: SeasonData, week: number): Game[] {
  const games = season.games.filter((g) => g.week === week)
  return games.length > 0 ? games : bracketFixtures(season, week)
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
