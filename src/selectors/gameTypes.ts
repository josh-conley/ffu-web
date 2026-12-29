import type { Game } from '@/data'

// What kind of game a game is: the one place the league's game types are defined (Josh,
// 2026-12-29; DECISIONS of that date).
//
//   Regular season  weeks 1–14 (13 in the ESPN era): every game that isn't `isPlayoff`.
//   Postseason      every `isPlayoff` game, in three parts:
//                     Playoffs     the championship bracket (Quarterfinal, Semifinal, Championship)
//                     Placement    the 3rd/5th/7th/9th Place games
//                     Toilet Bowl  the consolation bracket and its Last Place game
//   FFU Cup         the cross-league knockout. Not in the season files: see cupHistory.
//
// "Playoffs" means the championship bracket, never the whole postseason. Every stat counts the
// regular season alone unless a view lets the reader switch the other types on (Stats, Records).

export type GameType = 'regular' | 'postseason' | 'cup'

/** In the order the toggles show them. */
export const GAME_TYPES: readonly GameType[] = ['regular', 'postseason', 'cup']

/** The game types a stat counts. */
export type GameTypes = ReadonlySet<GameType>

/** The default everywhere: the regular season alone. */
export const REGULAR_SEASON: GameTypes = new Set<GameType>(['regular'])

export type PostseasonPart = 'playoffs' | 'placement' | 'toiletBowl'

type Classified = Pick<Game, 'isPlayoff' | 'bracket' | 'round'>

/** A season game's type (a Cup game is never one of these: its type is 'cup'). */
export const gameTypeOf = (game: Pick<Game, 'isPlayoff'>): GameType => (game.isPlayoff ? 'postseason' : 'regular')

const PLACE_GAME = /^\d+(st|nd|rd|th) Place$/

/**
 * Which part of the postseason a game is, or null for a regular-season game. Goes by the round's
 * name before the bracket field: the ESPN years (2018–20) file their 5th Place games under the
 * championship bracket, and a placement game is a placement game whatever bracket it's filed in.
 */
export function postseasonPart(game: Classified): PostseasonPart | null {
  if (!game.isPlayoff) return null
  if (game.bracket === 'consolation' || game.round === 'Last Place') return 'toiletBowl'
  if (game.round !== undefined && PLACE_GAME.test(game.round)) return 'placement'
  return game.bracket === 'placement' ? 'placement' : 'playoffs'
}

/** Placement games played by teams out of the playoffs proper, which count in a playoff record. */
const PLAYOFF_RECORD_PLACES = new Set(['3rd Place', '5th Place'])

/**
 * Does a game count toward a team's playoff record? The playoffs proper plus the 3rd and 5th Place
 * games, which only teams knocked out of the playoffs play (Josh, 2026-12-29). The 7th and 9th
 * Place games are the Toilet Bowl's and don't count.
 */
export function countsForPlayoffRecord(game: Classified): boolean {
  const part = postseasonPart(game)
  return part === 'playoffs' || (part === 'placement' && game.round !== undefined && PLAYOFF_RECORD_PLACES.has(game.round))
}

const isGameType = (s: string): s is GameType => (GAME_TYPES as readonly string[]).includes(s)

/** Game types from a URL value ("regular,cup"); anything unreadable or empty is the default. */
export function parseGameTypes(value: string | null): GameTypes {
  const types = (value ?? '').split(',').filter(isGameType)
  return types.length > 0 ? new Set(types) : REGULAR_SEASON
}

/** The URL value for a set of game types, in toggle order; null for the default (no param). */
export function formatGameTypes(types: GameTypes): string | null {
  const value = GAME_TYPES.filter((t) => types.has(t)).join(',')
  return value === 'regular' ? null : value
}

/** Switch one type on or off. The last one on stays on: a stat over no games is no stat. */
export function toggleGameType(types: GameTypes, type: GameType): GameTypes {
  const next = new Set(types)
  if (next.has(type)) next.delete(type)
  else next.add(type)
  return next.size > 0 ? next : types
}
