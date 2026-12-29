import type { GameParticipant, SeasonData } from '@/data'
import type { Tier } from '@/config/types'
import { regularSeasonWeeks } from '@/config'
import type { CupGame } from './cupHistory'
import { REGULAR_SEASON, type GameType, type GameTypes } from './gameTypes'
import { teamGames, typedGames, type TypedGame } from './typedGames'

// All-time game records across any set of seasons, over the game types chosen (the regular season
// by default; the Records page can switch on the postseason and the Cup). Two granularities:
// per-team-game (highest/lowest single-team scores) and per-matchup (blowout/closest/combined).
// Each record carries context (year/tier/week/round) so the UI can label/filter.

export interface GameContext {
  year: string
  tier: Tier
  week: number
  type: GameType
  /** A postseason round ("Championship") or a Cup round ("Round of 18"). */
  round?: string
}

export interface TeamGameRecord extends GameContext {
  memberId: string
  score: number
  opponentId: string
  opponentScore: number
  margin: number
  combined: number
}

export interface MatchupRecord extends GameContext {
  /** Each team's league, in `teams` order: two different ones for a Cup game between leagues. */
  tiers: [Tier, Tier]
  teams: GameParticipant[] // exactly two
  winnerId: string | null // null = tie
  margin: number
  combined: number
}

export interface RecordOptions {
  /** The game types counted. Default: the regular season. */
  types?: GameTypes
  /** The resolved Cup games (cupGames): needed only when `types` has the Cup. */
  cups?: readonly CupGame[]
  /** Caps each list (default: all). */
  limit?: number
}

/** One record per team per game of the chosen types (two per game). */
export function teamGameRecords(seasons: SeasonData[], types: GameTypes = REGULAR_SEASON, cups: readonly CupGame[] = []): TeamGameRecord[] {
  return teamGames(seasons, cups, types).map((g) => ({
    ...g,
    margin: Math.abs(g.score - g.opponentScore),
    combined: g.score + g.opponentScore,
  }))
}

function matchupOf(g: TypedGame): MatchupRecord {
  const [a, b] = g.sides
  const winnerId = a.score === b.score ? null : a.score > b.score ? a.memberId : b.memberId
  return {
    year: g.year,
    tier: a.tier,
    week: g.week,
    type: g.type,
    round: g.round,
    tiers: [a.tier, b.tier],
    teams: [
      { memberId: a.memberId, score: a.score },
      { memberId: b.memberId, score: b.score },
    ],
    winnerId,
    margin: Math.abs(a.score - b.score),
    combined: a.score + b.score,
  }
}

/**
 * One row per team-week: a team in a Cup game the week of its league game posted one score, so it
 * is one performance on a single-game leaderboard. Keeps the first, the league game.
 */
function onePerTeamWeek(rows: TeamGameRecord[]): TeamGameRecord[] {
  const seen = new Set<string>()
  return rows.filter((r) => {
    const key = `${r.year}|${r.week}|${r.memberId}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export interface RecordBook {
  highestGames: TeamGameRecord[]
  lowestGames: TeamGameRecord[]
  /** Losing scores, highest first: the best a team scored and still lost (a tie isn't a loss). */
  highestInLoss: TeamGameRecord[]
  /** Each team-season's lowest score (its floor), highest first (see seasonFloors). */
  highestFloors: TeamGameRecord[]
  biggestBlowouts: MatchupRecord[]
  closestGames: MatchupRecord[]
  highestCombined: MatchupRecord[]
  lowestCombined: MatchupRecord[]
}

const cap = <T>(rows: T[], limit?: number): T[] => (limit === undefined ? rows : rows.slice(0, limit))

/**
 * Each team's floor: its lowest regular-season score of a season (the earliest, on a tie), one
 * record per team-season. A floor is a regular-season measure whatever else is counted, so there
 * are none with the regular season off. Only finished regular seasons count: a few weeks in, a
 * team's floor is just its few scores so far, and would sit above every full season's.
 */
function seasonFloors(seasons: SeasonData[], types: GameTypes): TeamGameRecord[] {
  if (!types.has('regular')) return []
  const finished = seasons.filter((s) => new Set(s.games.filter((g) => !g.isPlayoff).map((g) => g.week)).size >= regularSeasonWeeks(s.era).length)
  const floors = new Map<string, TeamGameRecord>()
  for (const r of teamGameRecords(finished)) {
    const key = `${r.year}|${r.tier}|${r.memberId}`
    const floor = floors.get(key)
    if (floor === undefined || r.score < floor.score || (r.score === floor.score && r.week < floor.week)) floors.set(key, r)
  }
  return [...floors.values()]
}

/** The all-time record leaderboards in one pass. */
export function buildRecordBook(seasons: SeasonData[], { types = REGULAR_SEASON, cups = [], limit }: RecordOptions = {}): RecordBook {
  const teamRows = teamGameRecords(seasons, types, cups)
  const matchups = typedGames(seasons, cups, types).map(matchupOf)
  const ranked = (rows: TeamGameRecord[], by: (a: TeamGameRecord, b: TeamGameRecord) => number) => cap(onePerTeamWeek([...rows].sort(by)), limit)
  return {
    highestGames: ranked(teamRows, (a, b) => b.score - a.score),
    lowestGames: ranked(teamRows, (a, b) => a.score - b.score),
    highestInLoss: ranked(
      teamRows.filter((r) => r.score < r.opponentScore),
      (a, b) => b.score - a.score,
    ),
    highestFloors: cap(seasonFloors(seasons, types).sort((a, b) => b.score - a.score), limit),
    biggestBlowouts: cap([...matchups].sort((a, b) => b.margin - a.margin), limit),
    closestGames: cap([...matchups].sort((a, b) => a.margin - b.margin), limit),
    highestCombined: cap([...matchups].sort((a, b) => b.combined - a.combined), limit),
    lowestCombined: cap([...matchups].sort((a, b) => a.combined - b.combined), limit),
  }
}
