import type { Tier } from '@/config/types'
import type { SeasonData } from '@/data'
import type { CupGame } from './cupHistory'
import { countsForPlayoffRecord, gameTypeOf, type GameType, type GameTypes } from './gameTypes'

// Every game of the chosen types, league and Cup in one list, for the stats that count games
// (career tallies, high/low game, lineup efficiency, Records). The one place that knows a Cup game
// can also be a league game: two teams from one league paired in the Cup the week they play each
// other anyway play ONE game (DECISIONS 2026-10-26), so with the regular season counted it is that
// league game and isn't counted a second time as a Cup game.

export interface TypedSide {
  memberId: string
  /** The team's own league that season (a Cup game can be between two). */
  tier: Tier
  score: number
}

export interface TypedGame {
  year: string
  week: number
  type: GameType
  /** A postseason round ("Semifinal", "Last Place") or a Cup round ("Round of 18"). */
  round?: string
  /** Counts in a playoff record (see countsForPlayoffRecord). */
  playoffRecord: boolean
  sides: [TypedSide, TypedSide]
}

/** One team's side of a game: what the per-team stats fold. */
export interface TeamGame {
  year: string
  tier: Tier
  week: number
  type: GameType
  round?: string
  playoffRecord: boolean
  memberId: string
  score: number
  opponentId: string
  opponentScore: number
}

/** A team's week in its league: what a lineup belongs to (careerEfficiency's `counted`). */
export const teamWeekKey = (year: string, tier: Tier, week: number, memberId: string): string => `${year}|${tier}|${week}|${memberId}`

const pairKey = (year: string, week: number, a: string, b: string) => `${year}|${week}|${[a, b].sort().join('|')}`

function leagueGames(seasons: readonly SeasonData[], types: GameTypes): TypedGame[] {
  const out: TypedGame[] = []
  for (const season of seasons) {
    for (const game of season.games) {
      const type = gameTypeOf(game)
      const [a, b] = game.participants
      if (!types.has(type) || a === undefined || b === undefined) continue
      const side = (p: typeof a): TypedSide => ({ memberId: p.memberId, tier: season.tier, score: p.score })
      out.push({ year: season.year, week: game.week, type, round: game.round, playoffRecord: countsForPlayoffRecord(game), sides: [side(a), side(b)] })
    }
  }
  return out
}

/** The Cup games touching `seasons` (a side whose season is out of scope is dropped by teamGames). */
function cupTyped(seasons: readonly SeasonData[], cups: readonly CupGame[], types: GameTypes): TypedGame[] {
  if (!types.has('cup')) return []
  const inScope = new Set(seasons.map((s) => `${s.year}|${s.tier}`))
  // With the regular season counted, a Cup game that is also the pair's league game is already in.
  const league = new Set(
    types.has('regular')
      ? seasons.flatMap((s) => s.games.filter((g) => !g.isPlayoff).map((g) => pairKey(s.year, g.week, g.participants[0]?.memberId ?? '', g.participants[1]?.memberId ?? '')))
      : [],
  )
  return cups
    .filter((g) => inScope.has(`${g.year}|${g.a.tier}`) || inScope.has(`${g.year}|${g.b.tier}`))
    .filter((g) => !league.has(pairKey(g.year, g.week, g.a.ffuId, g.b.ffuId)))
    .map((g) => ({
      year: g.year,
      week: g.week,
      type: 'cup' as const,
      round: g.round,
      playoffRecord: false,
      sides: [
        { memberId: g.a.ffuId, tier: g.a.tier, score: g.a.score },
        { memberId: g.b.ffuId, tier: g.b.tier, score: g.b.score },
      ],
    }))
}

/** Every game of the chosen types in `seasons`, league games first. `cups` from cupGames. */
export function typedGames(seasons: readonly SeasonData[], cups: readonly CupGame[], types: GameTypes): TypedGame[] {
  return [...leagueGames(seasons, types), ...cupTyped(seasons, cups, types)]
}

/**
 * Each team's side of every game of the chosen types, only for teams whose season is in `seasons`:
 * on a one-league view, a Cup game against another league counts for this league's team alone.
 */
export function teamGames(seasons: readonly SeasonData[], cups: readonly CupGame[], types: GameTypes): TeamGame[] {
  const inScope = new Set(seasons.map((s) => `${s.year}|${s.tier}`))
  return typedGames(seasons, cups, types).flatMap((g) =>
    g.sides.flatMap((me, i) => {
      const opp = g.sides[1 - i]
      if (opp === undefined || !inScope.has(`${g.year}|${me.tier}`)) return []
      const { year, week, type, round, playoffRecord } = g
      return [{ year, tier: me.tier, week, type, round, playoffRecord, memberId: me.memberId, score: me.score, opponentId: opp.memberId, opponentScore: opp.score }]
    }),
  )
}
