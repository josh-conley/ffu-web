import { PLAYOFF_FIELD } from '@/config'
import { divisionStandings, type DivisionStanding } from './playoffDivisions'
import { settleTies, type PointsResolution } from './playoffDivisionOrder'
import {
  rankByRecord,
  tallyLines,
  type Ranked,
  type SeedingResult,
  type SeedingTeam,
  type TeamLine,
  type Tie,
  type TiebreakStep,
  type TieTeam,
  type WinLossTie,
} from './playoffTiebreak'

// Playoff SEEDING for a Sleeper-era league, as the bylaws set it (DECISIONS 2026-12-08):
//
//   "After the regular season is over, the top 2 division champions are awarded a first and second
//    seed in the playoff bracket. The top remaining 4 teams, the other division champion and the
//    three remaining teams with the best record, regardless of division, are seeded into the
//    playoffs."
//
//   1. Each division is ordered on its own, every tiebreaker used (playoffDivisions.ts). Its top
//      team wins it.
//   2. Seeds 1 and 2 are the two best division winners, compared with each other.
//   3. Everyone else is ONE list by record (a tie counts half a win). Teams level on record are
//      compared all at once, as equals: head to head as a record against the whole tied group, then
//      points for, then the later first-round draft pick (playoffTiebreak.ts). If that order puts a
//      team ahead of a division mate that finished above it in their division, it is circular, and
//      the whole group goes to points for instead, a division winner kept above its division mates
//      (playoffDivisionOrder.ts).
//   4. The other division winner is in. The best non-winners on the list fill the other places.
//      Seeds 3 onward follow the list: the playoff field first, then everyone else.
//
// Pure over a list of results, so the same code seeds the real standings (played games) and the
// playoff machine (played games plus picked winners).

export interface PlayoffField {
  teams: number
  byes: number
  divisionWinnerSeeds: number
}

/** A team in a tie on record, with its working. */
export interface SeedTieTeam {
  memberId: string
  seed: number
  divisionId?: number
  divisionWinner: boolean
  /** Record against the rest of the tied group. */
  headToHead: WinLossTie
  pointsFor: number
  draftSlot?: number
  /** What placed it: in the all-at-once comparison, or by points for when that was circular. */
  step: TiebreakStep
  /** A division winner moved up above division mates with more points (a circular tie only). */
  lifted: boolean
  /** Place within its own division. */
  divisionRank: number
}

/** A tie between division mates, broken within their division (head to head among them only). */
export interface DivisionTie {
  divisionId: number
  tie: Tie
}

/** A tie on record that set seeds: among the division winners for the byes, or among everyone else. */
export interface SeedTie {
  stage: 'byes' | 'field'
  record: WinLossTie
  /** Everyone level, in seed order. */
  teams: SeedTieTeam[]
  /** The order the all-at-once comparison gave. */
  compared: string[]
  /** That order broke a division's own order, so the group went to points for. */
  circular: boolean
  /**
   * The ties that ordered division mates in it, within their division (head to head among them
   * only), one per division, in seed order: what set the division order it keeps.
   */
  divisionTies: DivisionTie[]
}

export interface SeedRow extends TeamLine {
  seed: number
  /** Place within its own division, 1 = the division winner. */
  divisionRank: number
  divisionWinner: boolean
  /** A division winner that is in only because it won its division: the list would have left it out. */
  guaranteedSpot: boolean
  inPlayoffs: boolean
  bye: boolean
  /** The tie on record its seed came from; absent when its record set it apart. */
  tie?: SeedTie
  /** The tie that set its place within its division, if one did. */
  divisionTie?: DivisionTie
}

interface Placement {
  /** Seed order. */
  order: Ranked[]
  /** Everyone but the bye seeds, in list order (ties broken, circular ones by points for). */
  list: Ranked[]
  /** The circular ties, by their `teams` list. */
  circular: ReadonlyMap<readonly TieTeam[], PointsResolution>
  winnerIds: ReadonlySet<string>
  guaranteed: ReadonlySet<string>
  divisions: readonly DivisionStanding[]
  rankInDivision: ReadonlyMap<string, number>
  /** The division winners' tie for the byes, by team: what explains a winner that missed one. */
  byesTies: ReadonlyMap<string, Tie>
}

function placement(lines: readonly TeamLine[], divisions: readonly DivisionStanding[], results: readonly SeedingResult[], field: PlayoffField): Placement {
  const winners = rankByRecord(divisions.map((d) => d.order[0]!), results)
  const top = winners.slice(0, field.divisionWinnerSeeds)
  const topIds = new Set(top.map((r) => r.line.memberId))
  const winnerIds = new Set(winners.map((r) => r.line.memberId))
  const rankInDivision = new Map(divisions.flatMap((d) => d.order.map((l, i) => [l.memberId, i + 1] as const)))
  const { list, circular } = settleTies(rankByRecord(lines.filter((l) => !topIds.has(l.memberId)), results), rankInDivision, winnerIds)
  // The field's places after the byes: the other division winners, then the best non-winners.
  const places = Math.max(field.teams - top.length, 0)
  const wildCards = list.filter((r) => !winnerIds.has(r.line.memberId)).slice(0, Math.max(places - (winners.length - top.length), 0))
  const inField = new Set([...winnerIds, ...wildCards.map((r) => r.line.memberId)])
  return {
    order: [...top, ...list.filter((r) => inField.has(r.line.memberId)), ...list.filter((r) => !inField.has(r.line.memberId))],
    list,
    circular,
    rankInDivision,
    winnerIds,
    guaranteed: new Set(list.slice(places).flatMap((r) => (winnerIds.has(r.line.memberId) ? [r.line.memberId] : []))),
    divisions,
    byesTies: new Map(winners.flatMap((r) => (r.tie === undefined ? [] : [[r.line.memberId, r.tie] as const]))),
  }
}

/** The tie that set each team's place within its division, by team. */
const divisionTiesOf = (p: Placement): Map<string, DivisionTie> =>
  new Map(
    p.divisions.flatMap((d) => {
      const divisionId = d.order[0]!.divisionId!
      return [...d.titleTies, ...d.rivalTies].map(([id, tie]) => [id, { divisionId, tie }] as const)
    }),
  )

/** Each tie once (everyone in a tie shares its `teams` list), in the order given. */
const distinct = (ties: readonly DivisionTie[]) => [...new Map(ties.map((t) => [t.tie.teams, t] as const)).values()]

/** One tie as the page shows it: everyone in it in seed order, with what placed them. */
function seedTie(tie: Tie, p: Placement, seedOf: ReadonlyMap<string, number>, divisionTieOf: ReadonlyMap<string, DivisionTie>): SeedTie {
  const compared = tie.teams.map((t) => t.memberId)
  const onList = p.list.some((r) => r.tie?.teams === tie.teams)
  const byPoints = p.circular.get(tie.teams)
  const divisionOf = new Map(p.order.map((r) => [r.line.memberId, r.line.divisionId]))
  const bySeed = [...tie.teams].sort((a, b) => seedOf.get(a.memberId)! - seedOf.get(b.memberId)!)
  return {
    stage: onList ? 'field' : 'byes',
    record: tie.record,
    compared,
    circular: byPoints !== undefined,
    divisionTies: distinct(bySeed.flatMap((t) => divisionTieOf.get(t.memberId) ?? [])),
    teams: bySeed.map((t) => {
      const divisionId = divisionOf.get(t.memberId)
      return {
        ...t,
        seed: seedOf.get(t.memberId)!,
        ...(divisionId === undefined ? {} : { divisionId }),
        divisionWinner: p.winnerIds.has(t.memberId),
        step: byPoints?.step.get(t.memberId) ?? t.step,
        lifted: byPoints?.lifted.has(t.memberId) ?? false,
        divisionRank: p.rankInDivision.get(t.memberId) ?? 1,
      }
    }),
  }
}

/**
 * The tie each team's seed came from. A division winner left out of the byes can be in two ties
 * (the byes, then the list): the list's, which seeded it, else the one that cost it a bye.
 */
function seedTies(p: Placement, divisionTieOf: ReadonlyMap<string, DivisionTie>): Map<string, SeedTie> {
  const seedOf = new Map(p.order.map((r, i) => [r.line.memberId, i + 1]))
  const built = new Map<Tie['teams'], SeedTie>()
  const out = new Map<string, SeedTie>()
  for (const { line, tie: own } of p.order) {
    const tie = own ?? p.byesTies.get(line.memberId)
    if (tie === undefined) continue
    const shown = built.get(tie.teams) ?? seedTie(tie, p, seedOf, divisionTieOf)
    built.set(tie.teams, shown)
    out.set(line.memberId, shown)
  }
  return out
}

function toRows(p: Placement, field: PlayoffField): SeedRow[] {
  const divisionTie = divisionTiesOf(p)
  const ties = seedTies(p, divisionTie)
  const divisionRank = new Map(p.divisions.flatMap((d) => d.order.map((l, i) => [l.memberId, i + 1] as const)))
  return p.order.map(({ line }, i) => {
    const tie = ties.get(line.memberId)
    const inDivision = divisionTie.get(line.memberId)
    return {
      ...line,
      seed: i + 1,
      divisionRank: divisionRank.get(line.memberId) ?? 1,
      divisionWinner: p.winnerIds.has(line.memberId),
      guaranteedSpot: p.guaranteed.has(line.memberId),
      inPlayoffs: i < field.teams,
      bye: i < field.byes,
      ...(tie === undefined ? {} : { tie }),
      ...(inDivision === undefined ? {} : { divisionTie: inDivision }),
    }
  })
}

/** Every team's seed, 1 to N, under the league's rules (see the top of this file). */
export function playoffSeeding(
  teams: readonly SeedingTeam[],
  results: readonly SeedingResult[],
  field: PlayoffField = PLAYOFF_FIELD,
): SeedRow[] {
  const lines = tallyLines(teams, results)
  return toRows(placement(lines, divisionStandings(lines, results), results, field), field)
}
