import type { DivisionStanding, PlaceTie } from './playoffDivisions'
import { recordAgainst, type Ranked, type SeedingResult, type TeamLine, type Tie, type WinLossTie } from './playoffTiebreak'

// The full story of a group of teams level on record. Under the bylaws such a group is not broken
// in one go: rivals within a division are ordered first, then teams across divisions one place at
// a time (playoffDivisions.ts), so a four-way 7-7 can be settled as a division tie, then a wild
// card, then a seed. Each of those is a TieStep; a team's LevelGroup is everyone on its record and
// every step that ordered them, so the page can show the whole tie rather than the last pair.

/** Which decision of the seeding a tie settled. */
export type TieStage =
  | { kind: 'divisionTitle'; divisionId: number }
  | { kind: 'division'; divisionId: number }
  | { kind: 'byes' }
  | { kind: 'wildCard'; n: number }
  | { kind: 'seed'; n: number }

export interface TieStep {
  stage: TieStage
  /** The tie that ordered them (when `carried`, one broken at an earlier step). */
  tie: Tie
  /** The teams level at this step, in the order placed. */
  level: string[]
  /** No new tie: the teams kept the order an earlier step's tie gave them. */
  carried: boolean
}

export interface LevelTeam {
  memberId: string
  seed: number
  divisionId?: number
  divisionWinner: boolean
  pointsFor: number
  /** Record against the rest of the group. */
  headToHead: WinLossTie
}

export interface LevelGroup {
  record: WinLossTie
  /** Everyone on the record, in seed order. */
  teams: LevelTeam[]
  /** Every tie that ordered them, in the order applied. */
  steps: TieStep[]
}

/** Ties shared by several teams, each once (everyone in a tie shares its `teams` list). */
function distinct(ties: Iterable<Tie>): Tie[] {
  const byGroup = new Map<readonly unknown[], Tie>()
  for (const tie of ties) if (!byGroup.has(tie.teams)) byGroup.set(tie.teams, tie)
  return [...byGroup.values()]
}

const fresh = (tie: Tie, stage: TieStage): TieStep => ({ stage, tie, level: tie.teams.map((t) => t.memberId), carried: false })

/** Each division's title tie, then any tie among the rest (a title tie's leftovers keep its order, so aren't repeated). */
export function divisionSteps(divisions: readonly DivisionStanding[]): TieStep[] {
  return divisions.flatMap((d) => {
    const divisionId = d.order[0]!.divisionId!
    const title = distinct(d.titleTies.values())
    const titleGroups = new Set(title.map((t) => t.teams))
    const rivals = distinct(d.rivalTies.values()).filter((t) => !titleGroups.has(t.teams))
    return [
      ...title.map((t) => fresh(t, { kind: 'divisionTitle', divisionId })),
      ...rivals.map((t) => fresh(t, { kind: 'division', divisionId })),
    ]
  })
}

/** Ties within one ranked pool: the byes among the division winners, or a league without divisions. */
export function rankedSteps(ranked: readonly Ranked[], stage: (firstPlace: number) => TieStage): TieStep[] {
  return distinct(ranked.flatMap((r) => (r.tie === undefined ? [] : [r.tie]))).map((tie) => {
    const first = ranked.findIndex((r) => r.tie?.teams === tie.teams)
    return fresh(tie, stage(first + 1))
  })
}

/** The places of a cross-division comparison that went to a tie. */
export function placeSteps(ties: readonly PlaceTie[], stage: (place: number) => TieStage): TieStep[] {
  return ties.map(({ place, tie, level, carried }) => ({ stage: stage(place), tie, level, carried }))
}

const sameRecord = (a: WinLossTie, b: WinLossTie) => a.wins === b.wins && a.losses === b.losses && a.ties === b.ties

/**
 * Each team's level group, for every team that shares its record with another. `order` is the
 * final seeding (seed 1 first).
 */
export function levelGroups(
  order: readonly TeamLine[],
  steps: readonly TieStep[],
  context: { results: readonly SeedingResult[]; winnerIds: ReadonlySet<string> },
): Map<string, LevelGroup> {
  const groups = new Map<string, LevelGroup>()
  for (const line of order) {
    if (groups.has(line.memberId)) continue
    const members = order.filter((l) => sameRecord(l, line))
    if (members.length < 2) continue
    const ids = new Set(members.map((l) => l.memberId))
    const group: LevelGroup = {
      record: { wins: line.wins, losses: line.losses, ties: line.ties },
      teams: members.map((l) => ({
        memberId: l.memberId,
        seed: order.indexOf(l) + 1,
        ...(l.divisionId === undefined ? {} : { divisionId: l.divisionId }),
        divisionWinner: context.winnerIds.has(l.memberId),
        pointsFor: l.pointsFor,
        headToHead: recordAgainst(l.memberId, ids, context.results),
      })),
      steps: steps.filter((s) => sameRecord(s.tie.record, line)),
    }
    for (const id of ids) groups.set(id, group)
  }
  return groups
}
