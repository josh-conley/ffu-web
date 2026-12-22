import type { BracketMatch } from '@/empire/data/types'

/** A bracket drawn as a tree: the main path round by round, and the placement games beside it. */
export interface BracketTree {
  /** Each round's matches on the path to the final, ordered so each sits beside what feeds it. */
  rounds: BracketMatch[][]
  /** Everything else, in the order they're played: the games for 5th, 3rd (the consolation bracket's 7th, 9th). */
  placement: BracketMatch[]
  /** The tree is the classic 2-2-1 shape (6 teams, two byes), which can be drawn with connectors. */
  standardShape: boolean
}

/** Where a match sits in its column: beside the earliest match feeding it, else by its number. */
function feedOrder(m: BracketMatch, previous: readonly BracketMatch[]): number {
  const fed = m.sources.map((s) => (s ? previous.findIndex((p) => p.match === s.match) : -1)).filter((i) => i >= 0)
  return fed.length > 0 ? Math.min(...fed) : m.match
}

/**
 * A bracket as a tree. The main path is every match that isn't a placement game, plus the last
 * round's place-1 game (the final, or a toilet bowl's 12th-place game).
 */
export function bracketTree(matches: readonly BracketMatch[]): BracketTree {
  const lastRound = matches.reduce((max, m) => Math.max(max, m.round), 0)
  const main = (m: BracketMatch) => m.place === null || (m.round === lastRound && m.place === 1)
  const rounds: BracketMatch[][] = []
  for (let r = 1; r <= lastRound; r++) {
    const previous = rounds.at(-1) ?? []
    rounds.push(matches.filter((m) => m.round === r && main(m)).sort((a, b) => feedOrder(a, previous) - feedOrder(b, previous)))
  }
  // In the order they're played (5th place in week 16 before 3rd place in week 17), then by place.
  const placement = matches.filter((m) => !main(m)).sort((a, b) => a.round - b.round || (a.place ?? 0) - (b.place ?? 0))
  return { rounds, placement, standardShape: rounds.map((r) => r.length).join() === '2,2,1' }
}
