import type { BracketMatch, SeasonData } from '@/empire/data/types'
import { playedBrackets } from './playedBrackets'
import { consolationFormat } from './seeds'

/** The teams in a bracket. */
function bracketTeams(bracket: readonly BracketMatch[]): Set<number> {
  return new Set(bracket.flatMap((m) => m.rosterIds.filter((id): id is number => id !== null)))
}

/** The teams that made the playoffs (the winners bracket). */
export function playoffTeams(season: SeasonData): Set<number> {
  return bracketTeams(playedBrackets(season).winners)
}

/**
 * A decided losers-bracket placement match's two teams, better-placed first: whoever scored more.
 * A tie goes by Sleeper's call (the bylaws' top-scorer tiebreak), whose "winner" is the team that
 * advanced: the better one in a consolation bracket, the worse one in a toilet bowl.
 */
function byScore(season: SeasonData, m: BracketMatch, toilet: boolean): [number, number] | null {
  if (m.winner === null || m.loser === null) return null
  const game = season.games.find((g) => g.kind === 'consolation' && g.bracket?.round === m.round && g.bracket.match === m.match)
  const [a, b] = game?.sides ?? []
  if (!a || !b || a.points === b.points) return toilet ? [m.loser, m.winner] : [m.winner, m.loser]
  return a.points > b.points ? [a.rosterId, b.rosterId] : [b.rosterId, a.rosterId]
}

/**
 * Each team's final place, 1-12, from the two brackets' placement games (only those played).
 * Winners bracket: its final, 3rd- and 5th-place games decide 1st-6th. Losers bracket: as a
 * consolation bracket (2019-25) its games decide 7th, 9th and 11th, winners moving up; as a toilet
 * bowl (2026 on) they decide the bottom up, its final being the 12th-place game.
 */
export function finalPlaces(season: SeasonData): Map<number, number> {
  const places = new Map<number, number>()
  const brackets = playedBrackets(season)
  for (const m of brackets.winners) {
    if (m.place === null || m.winner === null || m.loser === null) continue
    places.set(m.winner, m.place)
    places.set(m.loser, m.place + 1)
  }
  const above = playoffTeams(season).size
  const toilet = consolationFormat(season) === 'toilet_bowl'
  for (const m of brackets.consolation) {
    const pair = m.place === null ? null : byScore(season, m, toilet)
    if (!pair || m.place === null) continue
    const better = toilet ? season.teams.length - m.place : above + m.place
    places.set(pair[0], better)
    places.set(pair[1], better + 1)
  }
  return places
}

/** The season's champion's roster, once the final is played. */
export function championOf(season: SeasonData): number | null {
  return playedBrackets(season).winners.find((m) => m.place === 1)?.winner ?? null
}

/** The final's loser, once it's played. */
export function runnerUpOf(season: SeasonData): number | null {
  return playedBrackets(season).winners.find((m) => m.place === 1)?.loser ?? null
}
