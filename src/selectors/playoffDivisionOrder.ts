import type { Ranked } from './playoffTiebreak'

// The one place a division still matters once its winner is known (DECISIONS 2026-12-08, revised):
// a division winner ranked among the wild cards (the one that missed a bye) is protected, so no team
// from its own division is seeded above it. Everything else about division order is gone: the rest
// of the teams are wild cards, compared as equals whatever their division.
//
// In practice it only bites inside a tie: a division mate with a better record can't exist (the
// winner has the division's best record), so a lift only ever moves the winner past division mates
// level with it whom the all-at-once comparison put ahead.

export interface Protected {
  list: Ranked[]
  /** Division winners moved up above division mates the comparison had ahead of them. */
  lifted: Set<string>
}

/** `list` with each division winner in it moved up to just above its highest division mate. */
export function protectDivisionWinners(list: readonly Ranked[], winnerIds: ReadonlySet<string>): Protected {
  const out = [...list]
  const lifted = new Set<string>()
  for (const winner of list.filter((r) => winnerIds.has(r.line.memberId))) {
    const first = out.findIndex((r) => r.line.divisionId !== undefined && r.line.divisionId === winner.line.divisionId)
    const at = out.indexOf(winner)
    if (first === -1 || first === at) continue
    out.splice(at, 1)
    out.splice(first, 0, winner)
    lifted.add(winner.line.memberId)
  }
  return { list: out, lifted }
}
