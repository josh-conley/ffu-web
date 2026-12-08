import { byPointsThenDraft, type Ranked, type TiebreakStep, type TieTeam } from './playoffTiebreak'

// The bylaws' division rule inside a tie on record (DECISIONS 2026-12-08). Teams level on record
// are first compared all at once, as equals (head to head against the whole group, then points for,
// then the draft). When that order keeps every division's own order (from its intra-division
// tiebreak), it stands. When it doesn't, the comparisons are circular: e.g. Sha'Dynasty ahead of
// Odin's Herr and He Hate Me, both ahead of Bucky Badgers, who finished above Sha'Dynasty in their
// division. Then, as the amendment's third example says, the WHOLE group goes to points for (then
// the draft), and a division winner still stays above its own division mates.

/** How a circular tie was settled, by points for: what placed each team, and the division winners moved up. */
export interface PointsResolution {
  step: ReadonlyMap<string, TiebreakStep>
  /** Division winners lifted above division mates that had more points. */
  lifted: ReadonlySet<string>
}

export interface Settled {
  list: Ranked[]
  /** The ties that were circular, by their `teams` list (shared by everyone in a tie). */
  circular: Map<readonly TieTeam[], PointsResolution>
}

/** Runs of teams broken in the same tie (everyone in a tie shares its `teams` list), as index lists. */
function tieGroups(ranked: readonly Ranked[]): number[][] {
  const groups: number[][] = []
  ranked.forEach((r, i) => {
    const prev = ranked[i - 1]
    const same = r.tie !== undefined && prev?.tie !== undefined && prev.tie.teams === r.tie.teams
    if (same) groups.at(-1)!.push(i)
    else groups.push([i])
  })
  return groups.filter((g) => g.length > 1)
}

/** True when some team is ahead of a division mate that finished above it in their division. */
export function breaksDivisionOrder(members: readonly Ranked[], rankInDivision: ReadonlyMap<string, number>): boolean {
  return members.some((a, i) =>
    members.slice(i + 1).some((b) => a.line.divisionId !== undefined && a.line.divisionId === b.line.divisionId && rankInDivision.get(a.line.memberId)! > rankInDivision.get(b.line.memberId)!),
  )
}

/** The group by points for (then the draft), each division winner moved up to its division's first place in it. */
function byPoints(members: readonly Ranked[], winnerIds: ReadonlySet<string>): { order: Ranked[]; resolution: PointsResolution } {
  const placed = byPointsThenDraft(members.map((r) => r.line))
  const order = placed.map(({ line }) => members.find((r) => r.line === line)!)
  const lifted = new Set<string>()
  for (const winner of order.filter((r) => winnerIds.has(r.line.memberId))) {
    const first = order.findIndex((r) => r.line.divisionId === winner.line.divisionId)
    const at = order.indexOf(winner)
    if (first === at) continue
    order.splice(at, 1)
    order.splice(first, 0, winner)
    lifted.add(winner.line.memberId)
  }
  return { order, resolution: { step: new Map(placed.map(({ line, step }) => [line.memberId, step])), lifted } }
}

/** `ranked` with each circular tie re-ordered by points for (see the top of this file). */
export function settleTies(ranked: readonly Ranked[], rankInDivision: ReadonlyMap<string, number>, winnerIds: ReadonlySet<string>): Settled {
  const list = [...ranked]
  const circular = new Map<readonly TieTeam[], PointsResolution>()
  for (const group of tieGroups(ranked)) {
    const members = group.map((i) => ranked[i]!)
    if (!breaksDivisionOrder(members, rankInDivision)) continue
    const { order, resolution } = byPoints(members, winnerIds)
    group.forEach((i, k) => {
      list[i] = order[k]!
    })
    circular.set(members[0]!.tie!.teams, resolution)
  }
  return { list, circular }
}
