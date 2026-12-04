import { pairAdjacent, pairReseeded } from '@/lib/cupPairing'
import type { Tier } from '@/config/types'
import type { SeasonData, Tournament, TournamentMatchup, TournamentParticipant } from '@/data'
import { scoreFor } from './games'

// Resolves a cross-tier knockout tournament into a displayable bracket. Pure: the tournament file
// carries only FACTS (participants + the opening pairings); everything below — each team's weekly
// score, every winner, and the pairings of later rounds — is DERIVED from the three tiers' season
// data for the round's week (Charter: "store facts, derive opinions").

// Only the games are read, so the live season (LiveSeasonData, read from Sleeper) resolves too.
export type SeasonsByTier = Partial<Record<Tier, Pick<SeasonData, 'games'>>>

export interface ResolvedSide {
  ffuId: string
  tier: Tier
  /** Seed from the draw (1–36); undefined before it. */
  seed?: number
  /** Score in this team's tier game for the round week; undefined when that week has no data yet. */
  score?: number
}

export interface ResolvedMatchup {
  a: ResolvedSide
  b: ResolvedSide
  /** Winning ffuId. Undefined while undecided (missing score) or on a tie. */
  winner?: string
  tie: boolean
}

export interface ResolvedRound {
  key: string
  label: string
  week: number
  matchups: ResolvedMatchup[]
  /**
   * Teams culled from THIS round's winners by the lowest-winner drop (usually 0 or 1). They won
   * here and are eliminated here — which is the round the rules put it in (see CUP_ROUND_RULES.r18,
   * "eliminated alongside the losers"), even though the JSON carries the flag on the round that
   * receives the shrunken field.
   */
  dropped: ResolvedSide[]
  /** The lowest-scoring winner of THIS round is culled (the next round carries the JSON flag).
   *  Known from the draw, before a game is played, unlike `dropped`. */
  dropsLowestWinner: boolean
}

export interface ResolvedTournament {
  name: string
  year: string
  rounds: ResolvedRound[]
  /** Set once the final is decided. */
  champion?: string
}

/** A winner carried into the next round, tagged with the score that won them their last game. */
interface Advancer {
  ffuId: string
  score: number
}

/** This team's score in its tier game for `week` (undefined if no such game / no data yet). */
export function weekScore(seasonsByTier: SeasonsByTier, tier: Tier, ffuId: string, week: number): number | undefined {
  const season = seasonsByTier[tier]
  if (season === undefined) return undefined
  for (const game of season.games) {
    if (game.week !== week) continue
    const score = scoreFor(game, ffuId)
    if (score !== undefined) return score
  }
  return undefined
}

/** The field by ffuId: each team's home tier and draw seed. */
type Field = Map<string, TournamentParticipant>

function resolveSide(field: Field, seasons: SeasonsByTier, ffuId: string, week: number): ResolvedSide {
  const entrant = field.get(ffuId)
  const tier = entrant?.tier ?? 'NATIONAL'
  return { ffuId, tier, seed: entrant?.seed, score: weekScore(seasons, tier, ffuId, week) }
}

function resolveMatchup(field: Field, seasons: SeasonsByTier, m: TournamentMatchup, week: number): ResolvedMatchup {
  const a = resolveSide(field, seasons, m.a, week)
  const b = resolveSide(field, seasons, m.b, week)
  if (a.score === undefined || b.score === undefined) return { a, b, tie: false }
  if (a.score === b.score) return { a, b, tie: true }
  return { a, b, tie: false, winner: a.score > b.score ? a.ffuId : b.ffuId }
}

/** Decided winners of a round, each tagged with their winning score (for the lowest-winner drop). */
function advancersOf(matchups: ResolvedMatchup[]): Advancer[] {
  const out: Advancer[] = []
  for (const m of matchups) {
    if (m.winner === undefined) continue
    const side = m.a.ffuId === m.winner ? m.a : m.b
    out.push({ ffuId: m.winner, score: side.score ?? 0 })
  }
  return out
}

/** Pool advancing into the next round, plus any team dropped as the lowest-scoring winner. */
function applyDrop(advancers: Advancer[], drop: boolean): { pool: Advancer[]; droppedId?: string } {
  if (!drop || advancers.length === 0) return { pool: advancers }
  const lowest = advancers.reduce((min, a) => (a.score < min.score ? a : min))
  return { pool: advancers.filter((a) => a !== lowest), droppedId: lowest.ffuId }
}

// ── Outline: the bracket's SHAPE, before anyone is drawn into it ──────────────────────────────
// Rounds and weeks are published ahead of the draw, so the field size alone determines how many
// games each round holds. Derived (never stored) from the same rounds the resolver walks, so the
// outline and the real bracket can never disagree about the shape.

export interface RoundOutline {
  key: string
  label: string
  week: number
  /** Teams entering this round. */
  entrants: number
  /** Games played in this round. */
  matchups: number
  /** Teams culled from THIS round's winners as the lowest-scoring winner (usually 0 or 1). */
  dropped: number
}

export function outlineTournament(t: Tournament): RoundOutline[] {
  const out: RoundOutline[] = []
  let entrants = t.fieldSize
  for (const round of t.rounds) {
    const drop = round.dropLowestWinner === true && entrants > 0 ? 1 : 0
    entrants -= drop
    const matchups = Math.floor(entrants / 2)
    // The flag rides on the round that inherits the smaller field, but the team it culls won its
    // game in the PREVIOUS round — so that is the round it counts as eliminated in.
    const previous = out[out.length - 1]
    if (previous !== undefined) previous.dropped = drop
    out.push({ key: round.key, label: round.label, week: round.week, entrants, matchups, dropped: 0 })
    entrants = matchups
  }
  return out
}

export function resolveTournament(t: Tournament, seasonsByTier: SeasonsByTier): ResolvedTournament {
  const field: Field = new Map(t.participants.map((p) => [p.ffuId, p]))
  const seedOf = new Map(t.participants.flatMap((p) => (p.seed !== undefined ? [[p.ffuId, p.seed] as const] : [])))
  const rounds: ResolvedRound[] = []
  let advancers: Advancer[] = []

  for (const [i, round] of t.rounds.entries()) {
    // A round is only paired once the previous one is fully decided: pairing a partial field would
    // put the wrong teams together (and the drop needs every winner's score).
    const previousRound = rounds[rounds.length - 1]
    const settled = previousRound === undefined || advancers.length === previousRound.matchups.length
    const { pool, droppedId } = settled ? applyDrop(advancers, round.dropLowestWinner === true) : { pool: [] }
    const ids = pool.map((a) => a.ffuId)
    // Authored pairings override the computed ones.
    const pairs = round.matchups ?? (round.reseed ? pairReseeded(ids, seedOf) : pairAdjacent(ids))
    const matchups = pairs.map((m) => resolveMatchup(field, seasonsByTier, m, round.week))
    // Attribute the culled winner to the round it actually played and won (see ResolvedRound.dropped),
    // and score it in THAT week — scoring it in this round's week would report a game it never played.
    if (droppedId !== undefined && previousRound !== undefined) {
      previousRound.dropped = [resolveSide(field, seasonsByTier, droppedId, previousRound.week)]
    }
    rounds.push({ key: round.key, label: round.label, week: round.week, matchups, dropped: [], dropsLowestWinner: t.rounds[i + 1]?.dropLowestWinner === true })
    advancers = advancersOf(matchups)
  }

  const final = rounds[rounds.length - 1]
  const champion = final?.matchups.length === 1 ? final.matchups[0]?.winner : undefined
  return { name: t.name, year: t.year, rounds, champion }
}

/** A Cup resolved against its own year's seasons, picked out of any set of seasons (other years
 *  are ignored). A year with none of its seasons in the set resolves to an undecided bracket. */
export function resolveCupFrom(t: Tournament, seasons: readonly SeasonData[]): ResolvedTournament {
  const seasonsByTier: SeasonsByTier = {}
  for (const s of seasons) if (s.year === t.year) seasonsByTier[s.tier] = s
  return resolveTournament(t, seasonsByTier)
}

/** How a decided Cup ended: the champion and the team they beat in the final, each with the side's
 *  seed, tier and final score. Undefined until the final has a winner. */
export interface CupFinalResult {
  champion: ResolvedSide
  runnerUp: ResolvedSide
}

export function cupFinalResult(cup: ResolvedTournament | undefined): CupFinalResult | undefined {
  const final = cup?.rounds.at(-1)?.matchups
  const game = final?.length === 1 ? final[0] : undefined
  if (!game?.winner) return undefined
  return game.winner === game.a.ffuId ? { champion: game.a, runnerUp: game.b } : { champion: game.b, runnerUp: game.a }
}
