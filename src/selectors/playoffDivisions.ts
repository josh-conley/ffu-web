import { rankByRecord, type Ranked, type SeedingResult, type TeamLine, type Tie } from './playoffTiebreak'

// The divisional half of the bylaws' tiebreak procedure: "Tiebreakers are first applied
// intra-divisionally to determine each division winner [...]. Tiebreakers are then applied among the
// remaining divisional rivals to determine seeding (exhausting all tiebreakers before comparing
// inter-divisionally)."
//
// So each division is put in order on its own first, its winner and then the rest ranked among
// themselves. That order then holds in every later comparison (playoffDivisionOrder.ts).
//
// A tie is broken once (playoffTiebreak.ts): if the title went to a three-way tie, the two it left
// keep the order that tie gave them.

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
