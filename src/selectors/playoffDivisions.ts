import { rankByRecord, type BrokenTies, type Ranked, type SeedingResult, type TeamLine, type Tie } from './playoffTiebreak'

// The divisional half of the bylaws' tiebreak procedure: "Tiebreakers are first applied
// intra-divisionally to determine each division winner [...]. Tiebreakers are then applied among the
// remaining divisional rivals to determine seeding (exhausting all tiebreakers before comparing
// inter-divisionally). Finally, teams are compared inter-divisionally."
//
// So each division is put in order on its own first, its winner and then the rest ranked among
// themselves. Teams from different divisions are then compared one place at a time, and only the
// best remaining team of each division is ever in the comparison: a team never passes a division
// rival that finished above it.
//
// A tie is broken once (playoffTiebreak.ts): if the title went to a three-way tie, the two it left
// keep the order that tie gave them, and the same goes for a tie that decided one place in the
// cross-division comparison when its other teams come up for the next.

export interface DivisionStanding {
  /** The division in order: its winner first, then the rest ranked among themselves. */
  order: TeamLine[]
  /** The tie that decided the title, for each team that was in it. */
  titleTies: Map<string, Tie>
  /** Ties among the rest of the division, behind the winner. */
  rivalTies: Map<string, Tie>
}

const tiesOf = (ranked: readonly Ranked[]) =>
  new Map(ranked.flatMap((r) => (r.tie === undefined ? [] : [[r.line.memberId, r.tie] as const])))

/** Each division's order and the ties that set it. Empty when no team has a division. */
export function divisionStandings(lines: readonly TeamLine[], results: readonly SeedingResult[]): DivisionStanding[] {
  const ids = [...new Set(lines.flatMap((l) => (l.divisionId === undefined ? [] : [l.divisionId])))]
  return ids.map((id) => {
    const ranked = rankByRecord(lines.filter((l) => l.divisionId === id), results)
    const winner = ranked[0]!
    const inTitleTie = new Set(winner.tie?.teams.map((t) => t.memberId))
    const rivals = rankByRecord(ranked.slice(1).map((r) => r.line), results, tiesOf(ranked))
    return {
      order: [winner.line, ...rivals.map((r) => r.line)],
      titleTies: tiesOf(ranked.filter((r) => inTitleTie.has(r.line.memberId))),
      rivalTies: tiesOf(rivals),
    }
  })
}

/** Index of the head that was picked, so its division's queue can move on. */
const queueOf = (queues: TeamLine[][], memberId: string) => queues.findIndex((q) => q[0]?.memberId === memberId)

/** One place decided across divisions: the best remaining team of each division, ranked; the first took the place. */
export type MergePlace = Ranked[]

export interface Merge {
  /** The pool in order. A team's tie is the last one it was part of when a place was decided. */
  ranked: Ranked[]
  /** Each place in turn, with the teams compared for it (the working behind `ranked`). */
  places: MergePlace[]
}

/**
 * Orders `pool` across divisions: the best remaining team of each division is compared (record,
 * then the tiebreakers among those level), the best of them takes the next place, and the
 * comparison starts again. Teams still level from a tie that decided an earlier place (or from
 * `earlier`, a previous pass over the same teams) keep that tie's order rather than breaking it again.
 */
export function mergeAcrossDivisions(
  pool: readonly TeamLine[],
  divisions: readonly DivisionStanding[],
  results: readonly SeedingResult[],
  earlier: BrokenTies = new Map(),
): Merge {
  const inPool = new Set(pool.map((l) => l.memberId))
  const ordered = new Set(divisions.flatMap((d) => d.order.map((l) => l.memberId)))
  const queues = [
    ...divisions.map((d) => d.order.filter((l) => inPool.has(l.memberId))),
    ...pool.filter((l) => !ordered.has(l.memberId)).map((l) => [l]),
  ]
  const lastTie = new Map<string, Tie>()
  const broken = new Map(earlier)
  const ranked: Ranked[] = []
  const places: MergePlace[] = []
  for (let heads = queues.flatMap((q) => q.slice(0, 1)); heads.length > 0; heads = queues.flatMap((q) => q.slice(0, 1))) {
    const compared = rankByRecord(heads, results, broken)
    const first = compared[0]!
    // Everyone in the tie that decided this place keeps it (shared `teams` marks the same tie group),
    // and keeps its order in it for the places still to decide.
    for (const r of compared) {
      if (r.tie === undefined || r.tie.teams !== first.tie?.teams) continue
      lastTie.set(r.line.memberId, r.tie)
      broken.set(r.line.memberId, r.tie)
    }
    const tie = lastTie.get(first.line.memberId)
    ranked.push(tie === undefined ? { line: first.line } : { line: first.line, tie })
    places.push(compared)
    queues[queueOf(queues, first.line.memberId)]!.shift()
  }
  return { ranked, places }
}
