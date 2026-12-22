import type { BracketMatch, Game, GameKind, GameSide } from '@/empire/data/types'
import type { RawMatchup } from './raw'

/** A matchup row's score: a commissioner's override when there is one. */
export function matchupPoints(m: RawMatchup): number {
  return m.custom_points ?? m.points ?? 0
}

/** The week's head-to-head pairs. Teams without a matchup id (a bye, or out of the playoffs) sit out. */
function pairs(week: readonly RawMatchup[]): [RawMatchup, RawMatchup][] {
  const byId = new Map<number, RawMatchup[]>()
  for (const m of week) {
    if (m.matchup_id === null) continue
    byId.set(m.matchup_id, [...(byId.get(m.matchup_id) ?? []), m])
  }
  return [...byId.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([id, ms]) => {
      if (ms.length !== 2) throw new Error(`matchup ${id} has ${ms.length} teams, expected 2`)
      return [ms[0]!, ms[1]!]
    })
}

const sameTeams = (match: BracketMatch, a: number, b: number) =>
  (match.rosterIds[0] === a && match.rosterIds[1] === b) || (match.rosterIds[0] === b && match.rosterIds[1] === a)

interface Brackets {
  winners: readonly BracketMatch[]
  consolation: readonly BracketMatch[]
}

/** A playoff-week game's place in the brackets. Every game those weeks is a bracket game. */
function bracketGame(brackets: Brackets, round: number, a: number, b: number): Pick<Game, 'kind' | 'bracket'> {
  const find = (list: readonly BracketMatch[]) => list.find((m) => m.round === round && sameTeams(m, a, b))
  const won = find(brackets.winners)
  const lost = won ? undefined : find(brackets.consolation)
  const match = won ?? lost
  if (!match) throw new Error(`playoff round ${round}: rosters ${a} and ${b} meet outside both brackets`)
  const kind: GameKind = won ? 'playoff' : 'consolation'
  return { kind, bracket: { round: match.round, match: match.match, place: match.place } }
}

/**
 * Every head-to-head game in weeks 1..lastWeek. `matchups` is indexed by week. Regular-season
 * weeks are plain games; playoff weeks are matched to their bracket so each game knows its round.
 */
export function normalizeGames(matchups: readonly RawMatchup[][], brackets: Brackets, playoffWeekStart: number, lastWeek: number): Game[] {
  const games: Game[] = []
  for (let week = 1; week <= lastWeek; week++) {
    for (const [a, b] of pairs(matchups[week] ?? [])) {
      const sides: [GameSide, GameSide] = [
        { rosterId: a.roster_id, points: matchupPoints(a) },
        { rosterId: b.roster_id, points: matchupPoints(b) },
      ]
      const placement =
        week < playoffWeekStart ? { kind: 'regular' as const, bracket: null } : bracketGame(brackets, week - playoffWeekStart + 1, a.roster_id, b.roster_id)
      games.push({ week, ...placement, sides })
    }
  }
  return games
}
