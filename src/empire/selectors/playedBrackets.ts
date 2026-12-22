import type { BracketMatch, BracketSource, Game, SeasonData } from '@/empire/data/types'
import { consolationFormat } from './seeds'

export interface Brackets {
  winners: BracketMatch[]
  consolation: BracketMatch[]
}

/** The final game two teams played in a bracket round's week, if any. */
function finalGame(season: SeasonData, round: number, a: number, b: number): Game | undefined {
  const week = season.playoffWeeks[round - 1]
  if (week === undefined || week > season.lastFinalWeek) return undefined
  return season.games.find((g) => g.week === week && g.sides.some((s) => s.rosterId === a) && g.sides.some((s) => s.rosterId === b))
}

/** The two points totals of a match's final game, in its slot order; undefined before it's final. */
function finalScores(season: SeasonData, m: BracketMatch): [number, number] | undefined {
  const [a, b] = m.rosterIds
  if (a === null || b === null) return undefined
  const game = finalGame(season, m.round, a, b)
  const pa = game?.sides.find((s) => s.rosterId === a)?.points
  const pb = game?.sides.find((s) => s.rosterId === b)?.points
  return pa === undefined || pb === undefined ? undefined : [pa, pb]
}

/** Records a match's result from its final game, unless Sleeper has or it was a tie. */
function decide(season: SeasonData, m: BracketMatch, lowerAdvances: boolean): void {
  const scores = m.winner === null ? finalScores(season, m) : undefined
  if (!scores || scores[0] === scores[1]) return
  const [a, b] = m.rosterIds as [number, number]
  const [higher, lower] = scores[0] > scores[1] ? [a, b] : [b, a]
  m.winner = lowerAdvances ? lower : higher
  m.loser = lowerAdvances ? higher : lower
}

/**
 * One bracket with every result its final games decide. Sleeper fills in a round's winners (and the
 * next round's teams) a day or so after the round's games end; until then the brackets would show
 * a finished round as undecided and the next round as unknown. A decided match's `winner` keeps
 * Sleeper's meaning, the team that advances: the higher score, except in a toilet bowl, where the
 * loser advances. A tie is left for Sleeper's tiebreak (the bylaws' top-scorer rule).
 */
function play(season: SeasonData, bracket: readonly BracketMatch[], lowerAdvances: boolean): BracketMatch[] {
  const out = bracket.map((m) => ({ ...m, rosterIds: [...m.rosterIds] as BracketMatch['rosterIds'] })).sort((a, b) => a.round - b.round || a.match - b.match)
  const byMatch = new Map(out.map((m) => [m.match, m]))
  const fromSource = (src: BracketSource | null) => {
    const from = src ? byMatch.get(src.match) : undefined
    return (src?.outcome === 'winner' ? from?.winner : from?.loser) ?? null
  }
  for (const m of out) {
    m.rosterIds = [m.rosterIds[0] ?? fromSource(m.sources[0]), m.rosterIds[1] ?? fromSource(m.sources[1])]
    decide(season, m, lowerAdvances)
  }
  return out
}

const cache = new WeakMap<SeasonData, Brackets>()

/**
 * The season's brackets as played so far: Sleeper's, with any result it hasn't recorded yet taken
 * from the final games (see play). Everything that shows or places teams reads these; only the
 * check of Sleeper's own record (consistency.ts) reads `season.brackets` directly.
 */
export function playedBrackets(season: SeasonData): Brackets {
  let hit = cache.get(season)
  if (!hit) {
    hit = { winners: play(season, season.brackets.winners, false), consolation: play(season, season.brackets.consolation, consolationFormat(season) === 'toilet_bowl') }
    cache.set(season, hit)
  }
  return hit
}

/**
 * A playoff week's games before Sleeper has scheduled them: the round's matches whose two teams are
 * known, as 0-0 games. Empty once Sleeper has games for the week (or for a regular-season week).
 */
export function bracketFixtures(season: SeasonData, week: number): Game[] {
  const round = season.playoffWeeks.indexOf(week) + 1
  if (round === 0 || season.games.some((g) => g.week === week)) return []
  const { winners, consolation } = playedBrackets(season)
  const fixtures = (list: BracketMatch[], kind: Game['kind']): Game[] =>
    list.flatMap((m) => {
      const [a, b] = m.rosterIds
      if (m.round !== round || a === null || b === null) return []
      return [{ week, kind, bracket: { round: m.round, match: m.match, place: m.place }, sides: [{ rosterId: a, points: 0 }, { rosterId: b, points: 0 }] }]
    })
  return [...fixtures(winners, 'playoff'), ...fixtures(consolation, 'consolation')]
}

/** A bracket match's game (once Sleeper has scheduled it) and who won it on the field. */
export interface MatchOutcome {
  game: Game | undefined
  /** The higher score once the game is final (in a toilet bowl too: that team did NOT advance); a tie goes by Sleeper's call. */
  gameWinner: number | null
}

export function matchOutcome(season: SeasonData, kind: 'playoff' | 'consolation', m: BracketMatch): MatchOutcome {
  const week = season.playoffWeeks[m.round - 1]
  const [a, b] = m.rosterIds
  const game = season.games.find((g) => g.week === week && g.kind === kind && g.sides.some((s) => s.rosterId === a) && g.sides.some((s) => s.rosterId === b))
  if (!game || week === undefined || week > season.lastFinalWeek) return { game, gameWinner: null }
  const [x, y] = game.sides
  if (x.points !== y.points) return { game, gameWinner: x.points > y.points ? x.rosterId : y.rosterId }
  const lowerAdvances = kind === 'consolation' && consolationFormat(season) === 'toilet_bowl'
  return { game, gameWinner: lowerAdvances ? m.loser : m.winner }
}
