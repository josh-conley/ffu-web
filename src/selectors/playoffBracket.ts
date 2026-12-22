import { PLAYOFF_FIELD } from '@/config'
import type { SeedRow } from './playoffSeeding'

// The postseason brackets of one league, as the bylaws set them:
//
//   "Teams seeded 1-6 will compete for the championship, teams seeded 7-12 will compete in a
//    consolation bracket to avoid relegation. All teams will be reseeded in the second round of
//    playoff competition, with the highest seed competing against the lowest remaining seed, etc.
//    In the event of a tie in the playoffs, the team who scored more points during the regular
//    season wins the tiebreaker."
//
// Both brackets are six teams over three weeks, and both pair the same way every round: the best
// seed left against the worst. They differ in who sits out the first round and who moves on:
//   - Playoffs (seeds 1–6): seeds 1–2 have the bye (a good one); winners advance. Week 15 is 3v6
//     and 4v5, week 16 the semifinals (plus 5th place), week 17 the championship (plus 3rd place).
//   - Toilet bowl (seeds 7–12): seeds 11–12 have the bye (a bad one: straight to the semifinals);
//     LOSERS advance. Week 15 is 7v10 and 8v9, week 16 the semifinals (the week-15 winners play
//     for 7th), week 17 the Last Place game (the semifinal winners play for 9th).
// The reseed reads the same in both: of the four teams in round two, the best seed plays the worst.
// Sleeper's own 2025 toilet bowl was paired exactly so (12 met the best-seeded team to lose).
//
// Seeds come from playoffSeeding.ts; results from each team's own score in the week, whoever Sleeper
// paired it with. The pairings are the bylaws', so a Sleeper bracket seeded differently can't move
// them (ai-docs/DECISIONS.md, 2026-12-15).

export type BracketKind = 'playoffs' | 'toilet'

/** One playoff week: every team's points in it. */
export interface PlayoffWeek {
  week: number
  /** The week is over, so its results stand. */
  final: boolean
  points: ReadonlyMap<string, number>
}

export interface BracketTeam {
  memberId: string
  seed: number
  /** Points in the game's week, once the week has begun. */
  score?: number
}

/** A place in a game whose team isn't known yet, described by where it comes from. */
export interface PendingSide {
  pending: string
}

export type BracketSide = BracketTeam | PendingSide

export type BracketGameStatus = 'upcoming' | 'live' | 'final'

export interface BracketGame {
  key: string
  week: number
  /** 'Quarterfinal', 'Championship', '5th Place', 'Last Place'… */
  label: string
  /** Decides a final place (5th, 7th, 3rd, 9th) rather than who moves on. */
  placement: boolean
  sides: [BracketSide, BracketSide]
  status: BracketGameStatus
  /** Who won the game, once the week is final. In the toilet bowl the loser is the one who moves on. */
  winnerId?: string
}

export interface BracketRound {
  week: number
  label: string
  games: BracketGame[]
  /** Teams that sit this round out (the first round only). */
  byes: BracketTeam[]
}

export interface PlayoffBracket {
  kind: BracketKind
  rounds: BracketRound[]
}

export const isBracketTeam = (side: BracketSide): side is BracketTeam => 'memberId' in side

type Entrant = SeedRow | PendingSide

const ROUND_LABELS = ['Quarterfinals', 'Semifinals', 'Finals'] as const

/** What each bracket calls its games, and the words for who moves on and who drops out. */
const NAMES: Record<BracketKind, { main: readonly string[]; placement: readonly string[]; through: string; out: string }> = {
  playoffs: { main: ['Quarterfinal', 'Semifinal', 'Championship'], placement: ['', '5th Place', '3rd Place'], through: 'winner', out: 'loser' },
  toilet: { main: ['Quarterfinal', 'Semifinal', 'Last Place'], placement: ['', '7th Place', '9th Place'], through: 'loser', out: 'winner' },
}

const bySeed = (a: SeedRow, b: SeedRow) => a.seed - b.seed

/** Best against worst, second best against second worst: `teams` in seed order, an even number. */
function bestAgainstWorst<T>(teams: readonly T[]): [T, T][] {
  const half = teams.length / 2
  return teams.slice(0, half).map((team, i) => [team, teams[teams.length - 1 - i]!])
}

/** The game's winner: more points, else more regular-season points (the bylaws), else the better seed. */
function winnerOf(a: SeedRow, b: SeedRow, points: ReadonlyMap<string, number>): SeedRow {
  const sa = points.get(a.memberId) ?? 0
  const sb = points.get(b.memberId) ?? 0
  if (sa !== sb) return sa > sb ? a : b
  // Not in the bylaws past points for; a dead heat on both has never happened, but a game needs a winner.
  if (a.pointsFor !== b.pointsFor) return a.pointsFor > b.pointsFor ? a : b
  return a.seed < b.seed ? a : b
}

const sideOf = (entrant: Entrant, week: PlayoffWeek | undefined): BracketSide => {
  if (!('memberId' in entrant)) return entrant
  const score = week?.points.get(entrant.memberId)
  return { memberId: entrant.memberId, seed: entrant.seed, ...(score === undefined ? {} : { score }) }
}

interface Played {
  game: BracketGame
  /** Who moves on and who drops out, once the game is decided. */
  through?: SeedRow
  out?: SeedRow
}

function play(kind: BracketKind, key: string, label: string, placement: boolean, pair: [Entrant, Entrant], week: number, weeks: ReadonlyMap<number, PlayoffWeek>): Played {
  const data = weeks.get(week)
  const sides: [BracketSide, BracketSide] = [sideOf(pair[0], data), sideOf(pair[1], data)]
  const [a, b] = pair
  const known = 'memberId' in a && 'memberId' in b
  const started = sides.some((s) => isBracketTeam(s) && (s.score ?? 0) > 0)
  const status: BracketGameStatus = data?.final && known ? 'final' : started ? 'live' : 'upcoming'
  const game: BracketGame = { key, week, label, placement, sides, status }
  if (status !== 'final' || !known) return { game }
  const winner = winnerOf(a, b, data!.points)
  const loser = winner === a ? b : a
  const [through, out] = kind === 'playoffs' ? [winner, loser] : [loser, winner]
  return { game: { ...game, winnerId: winner.memberId }, through, out }
}

/** Everyone a round sends on (or out), best seed first, or undefined until its games are decided. */
function decided(played: readonly Played[], pick: 'through' | 'out'): SeedRow[] | undefined {
  const teams = played.map((p) => p[pick])
  return teams.every((t): t is SeedRow => t !== undefined) ? [...teams].sort(bySeed) : undefined
}

const pending = (text: string): PendingSide => ({ pending: text })
const twoPending = (text: string): [PendingSide, PendingSide] => [pending(text), pending(text)]

/** Round two before round one is decided: the bye teams, each against the place the reseed holds for it. */
function pendingSemis(kind: BracketKind, byes: readonly SeedRow[]): [Entrant, Entrant][] {
  const [first, second] = byes as [SeedRow, SeedRow]
  if (kind === 'playoffs') return [[first, pending('Lowest seed left')], [second, pending('Highest seed left')]]
  // Toilet bowl: 11 and 12 are the worst of the four, so the best team to lose meets 12.
  return [[pending('Highest seed to lose'), second], [pending('Lowest seed to lose'), first]]
}

function bracketOf(kind: BracketKind, entrants: readonly SeedRow[], weeks: ReadonlyMap<number, PlayoffWeek>, firstWeek: number): PlayoffBracket {
  const names = NAMES[kind]
  const byeCount = PLAYOFF_FIELD.byes
  const byes = kind === 'playoffs' ? entrants.slice(0, byeCount) : entrants.slice(entrants.length - byeCount)
  const field = kind === 'playoffs' ? entrants.slice(byeCount) : entrants.slice(0, entrants.length - byeCount)
  const weekOf = (round: number) => firstWeek + round
  const games = (round: number, label: string, placement: boolean, pairs: [Entrant, Entrant][]) =>
    pairs.map((pair, i) => play(kind, `${kind}-${round}-${placement ? 'p' : 'm'}${i}`, label, placement, pair, weekOf(round), weeks))

  const r1 = games(0, names.main[0]!, false, bestAgainstWorst(field))
  const r1Through = decided(r1, 'through')
  const r1Out = decided(r1, 'out')
  const r2 = games(1, names.main[1]!, false, r1Through ? bestAgainstWorst([...byes, ...r1Through].sort(bySeed)) : pendingSemis(kind, byes))
  const r2Placement = games(1, names.placement[1]!, true, [r1Out ? (r1Out as [SeedRow, SeedRow]) : twoPending(`Quarterfinal ${names.out}`)])
  const r2Through = decided(r2, 'through')
  const r2Out = decided(r2, 'out')
  const r3 = games(2, names.main[2]!, false, [r2Through ? (r2Through as [SeedRow, SeedRow]) : twoPending(`Semifinal ${names.through}`)])
  const r3Placement = games(2, names.placement[2]!, true, [r2Out ? (r2Out as [SeedRow, SeedRow]) : twoPending(`Semifinal ${names.out}`)])

  const round = (i: number, played: Played[], extra: BracketTeam[] = []): BracketRound => ({
    week: weekOf(i),
    label: ROUND_LABELS[i]!,
    games: played.map((p) => p.game),
    byes: extra,
  })
  return {
    kind,
    rounds: [
      round(0, r1, byes.map((t) => sideOf(t, undefined) as BracketTeam)),
      round(1, [...r2, ...r2Placement]),
      round(2, [...r3, ...r3Placement]),
    ],
  }
}

/**
 * Both brackets of a league: the playoffs from seeds 1–6 and the toilet bowl from the rest, with
 * results from the playoff weeks so far. `rows` are the seeds (playoffSeeding), `firstWeek` the
 * league's first playoff week.
 */
export function leagueBrackets(rows: readonly SeedRow[], weeks: readonly PlayoffWeek[], firstWeek: number): { playoffs: PlayoffBracket; toilet: PlayoffBracket } {
  const seeded = [...rows].sort(bySeed)
  const byWeek = new Map(weeks.map((w) => [w.week, w]))
  return {
    playoffs: bracketOf('playoffs', seeded.slice(0, PLAYOFF_FIELD.teams), byWeek, firstWeek),
    toilet: bracketOf('toilet', seeded.slice(PLAYOFF_FIELD.teams), byWeek, firstWeek),
  }
}

/**
 * What a postseason game means for the leagues: who changes league on it. `promotion` in the playoffs
 * (in a league with one above it), `relegation` in the toilet bowl (in a league with one below).
 */
export interface TierStakes {
  move: 'promotion' | 'relegation'
  /** Who moves: the game's winner, its loser, or both teams (they already have). */
  who: 'winner' | 'loser' | 'both'
}

/**
 * The games that move teams between leagues: three up, three down.
 *   Promotion (top three): both teams in the Championship, and the winner of the 3rd Place game.
 *   Relegation (bottom three, 10th–12th): the loser of either toilet bowl semifinal (both go on to
 *   the Last Place game, so it has both teams already down) and the loser of the 9th Place game.
 * Null for every other game. Whether the league can go up or down is the caller's (config).
 */
export function tierStakes(kind: BracketKind, game: BracketGame): TierStakes | null {
  const { main, placement } = NAMES[kind]
  const move = kind === 'playoffs' ? 'promotion' : 'relegation'
  if (!game.placement && game.label === main[2]) return { move, who: 'both' }
  if (game.placement && game.label === placement[2]) return { move, who: kind === 'playoffs' ? 'winner' : 'loser' }
  if (kind === 'toilet' && !game.placement && game.label === main[1]) return { move, who: 'loser' }
  return null
}

/** The teams a game has moved so far: its winner or loser once it's final, or both once they're known. */
export function movedBy(kind: BracketKind, game: BracketGame): string[] {
  const stakes = tierStakes(kind, game)
  const teams = game.sides.filter(isBracketTeam).map((s) => s.memberId)
  if (!stakes) return []
  if (stakes.who === 'both') return teams
  if (game.status !== 'final' || game.winnerId === undefined) return []
  return teams.filter((id) => (stakes.who === 'winner' ? id === game.winnerId : id !== game.winnerId))
}
