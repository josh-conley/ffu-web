import { PLAYOFF_FIELD } from '@/config'
import { divisionStandings, mergeAcrossDivisions, type DivisionStanding, type MergePlace } from './playoffDivisions'
import { rankByRecord, tallyLines, type Ranked, type SeedingResult, type SeedingTeam, type TeamLine, type Tie } from './playoffTiebreak'

// Playoff SEEDING for a Sleeper-era league, as the bylaws set it (DECISIONS 2026-12-01):
//
//   "After the regular season is over, the top 2 division champions are awarded a first and second
//    seed in the playoff bracket. The top remaining 4 teams, the other division champion and the
//    three remaining teams with the best record, regardless of division, are seeded into the
//    playoffs."
//
//   1. Teams are ordered by win% (a tie counts half a win), ties broken head to head, then points
//      for, then the later first-round draft pick (playoffTiebreak.ts).
//   2. Each division is ordered on its own: the winner, then the rest among themselves
//      (playoffDivisions.ts).
//   3. Seeds 1 and 2 are the two best division winners.
//   4. The other division winner is IN. The remaining places ("wild cards") go to the best of the
//      teams that did not win their division; the winner is not part of that race.
//   5. Seeds 3 onward order those qualifiers, then everyone else, across divisions one place at a
//      time (a team never passes a division rival that finished above it).
//
// Pure over a list of results, so the same code seeds the real standings (played games) and the
// playoff machine (played games plus picked winners). The same pass also keeps its working, step by
// step (`seedingWalkthrough`), so the page explains exactly the seeding it shows.

/**
 * Where a tie was broken: for a division title, among the rest of a division, among the division
 * winners (for the byes), for the wild cards, or in seeding the qualifiers.
 */
export type TieContext = 'division' | 'divisionRivals' | 'divisionWinners' | 'wildCard' | 'field'

export interface SeedTie extends Tie {
  context: TieContext
}

export interface SeedRow extends TeamLine {
  seed: number
  /** Place within its own division, 1 = the division winner. */
  divisionRank: number
  divisionWinner: boolean
  /** A division winner that is in only because it won its division: the wild-card race would have left it out. */
  guaranteedSpot: boolean
  inPlayoffs: boolean
  bye: boolean
  /**
   * Every tie that shaped this team's place, in the order they were applied: a division title, its
   * place among the rest of its division, the byes, the wild cards, and its seed. Empty when its
   * record set it apart each time.
   */
  tiebreaks: SeedTie[]
}

export interface PlayoffField {
  teams: number
  byes: number
  divisionWinnerSeeds: number
}

/** One division's order, winner first, and the distinct ties that set it (the title's first). */
export interface DivisionStep {
  divisionId: number
  order: TeamLine[]
  ties: Tie[]
}

/** The working behind the seeds, in the bylaws' order of steps. */
export interface SeedingWalkthrough {
  field: PlayoffField
  divisions: DivisionStep[]
  /** The division winners ranked for the byes: the first `field.divisionWinnerSeeds` take seeds 1 up. */
  winners: Ranked[]
  /** The race among the teams that did not win a division, place by place: the first `spots` are in. */
  wildCards: { spots: number; places: MergePlace[] }
  /** The other division winner(s) and the wild cards, seeded place by place from `firstSeed`. */
  seeding: { firstSeed: number; places: MergePlace[] }
}

type TieMap = ReadonlyMap<string, Tie>

interface Ties {
  division: TieMap
  divisionRivals: TieMap
  divisionWinners: TieMap
  wildCard: TieMap
  field: TieMap
}

const CONTEXTS: readonly TieContext[] = ['division', 'divisionRivals', 'divisionWinners', 'wildCard', 'field']

const tieMap = (ranked: readonly Ranked[]): TieMap =>
  new Map(ranked.flatMap((r) => (r.tie === undefined ? [] : [[r.line.memberId, r.tie] as const])))

const mergeMaps = (maps: readonly TieMap[]): TieMap => new Map(maps.flatMap((m) => [...m]))

interface Placement {
  order: TeamLine[]
  ties: Ties
  winnerIds: ReadonlySet<string>
  guaranteed: ReadonlySet<string>
  divisionRank: ReadonlyMap<string, number>
}

/** Same record, same teams: the same tie, so the same outcome (e.g. two wild cards then seeded against each other). */
const tieKey = (tie: Tie) => `${tie.record.wins}-${tie.record.losses}-${tie.record.ties}:${tie.teams.map((t) => t.memberId).sort().join(',')}`

/** A team's ties in the order applied, each one once: a repeat of an earlier tie adds nothing. */
function tiesFor(memberId: string, ties: Ties): SeedTie[] {
  const seen = new Set<string>()
  return CONTEXTS.flatMap((context) => {
    const tie = ties[context].get(memberId)
    if (tie === undefined || seen.has(tieKey(tie))) return []
    seen.add(tieKey(tie))
    return [{ ...tie, context }]
  })
}

function toRows({ order, ties, winnerIds, guaranteed, divisionRank }: Placement, field: PlayoffField): SeedRow[] {
  return order.map((line, i) => ({
    ...line,
    seed: i + 1,
    divisionRank: divisionRank.get(line.memberId) ?? 1,
    divisionWinner: winnerIds.has(line.memberId),
    guaranteedSpot: guaranteed.has(line.memberId),
    inPlayoffs: i < field.teams,
    bye: i < field.byes,
    tiebreaks: tiesFor(line.memberId, ties),
  }))
}

/** Division winners the wild-card race would have left outside the `spots` it fills. */
function guaranteedWinners(
  winners: readonly TeamLine[],
  others: readonly TeamLine[],
  spots: number,
  context: { divisions: readonly DivisionStanding[]; results: readonly SeedingResult[] },
): Set<string> {
  if (winners.length === 0) return new Set()
  const ids = new Set(winners.map((w) => w.memberId))
  const race = mergeAcrossDivisions([...winners, ...others], context.divisions, context.results).ranked
  return new Set(race.slice(Math.max(spots, 0)).flatMap((r) => (ids.has(r.line.memberId) ? [r.line.memberId] : [])))
}

/** Ties shared by several teams, each once (a tie's teams list is shared by everyone in it). */
function distinctTies(ties: Iterable<Tie>): Tie[] {
  const byGroup = new Map<readonly unknown[], Tie>()
  for (const tie of ties) if (!byGroup.has(tie.teams)) byGroup.set(tie.teams, tie)
  return [...byGroup.values()]
}

interface Plan {
  placement: Placement
  /** Absent without divisions: there are no steps to walk through. */
  walkthrough?: SeedingWalkthrough
}

function withDivisions(lines: TeamLine[], divisions: DivisionStanding[], results: readonly SeedingResult[], field: PlayoffField): Required<Plan> {
  const winners = rankByRecord(divisions.map((d) => d.order[0]!), results)
  const top = winners.slice(0, field.divisionWinnerSeeds)
  const lockedIn = winners.slice(field.divisionWinnerSeeds).map((r) => r.line)
  const winnerIds = new Set(winners.map((r) => r.line.memberId))
  const others = lines.filter((l) => !winnerIds.has(l.memberId))
  const race = mergeAcrossDivisions(others, divisions, results)
  const spots = Math.max(field.teams - top.length - lockedIn.length, 0)
  // The wild cards keep, among themselves, the order the race gave them.
  const seeded = mergeAcrossDivisions([...lockedIn, ...race.ranked.slice(0, spots).map((r) => r.line)], divisions, results, tieMap(race.ranked))
  const placement: Placement = {
    order: [...top, ...seeded.ranked, ...race.ranked.slice(spots)].map((r) => r.line),
    ties: {
      division: mergeMaps(divisions.map((d) => d.titleTies)),
      divisionRivals: mergeMaps(divisions.map((d) => d.rivalTies)),
      divisionWinners: tieMap(winners),
      wildCard: tieMap(race.ranked),
      field: tieMap(seeded.ranked),
    },
    winnerIds,
    guaranteed: guaranteedWinners(lockedIn, others, field.teams - top.length, { divisions, results }),
    divisionRank: new Map(divisions.flatMap((d) => d.order.map((l, i) => [l.memberId, i + 1] as const))),
  }
  const walkthrough: SeedingWalkthrough = {
    field,
    divisions: divisions.map((d) => ({
      divisionId: d.order[0]!.divisionId!,
      order: d.order,
      ties: distinctTies([...d.titleTies.values(), ...d.rivalTies.values()]),
    })),
    winners,
    wildCards: { spots, places: race.places },
    seeding: { firstSeed: top.length + 1, places: seeded.places },
  }
  return { placement, walkthrough }
}

/** The seeding and its working. */
function plan(teams: readonly SeedingTeam[], results: readonly SeedingResult[], field: PlayoffField): Plan {
  const lines = tallyLines(teams, results)
  const divisions = divisionStandings(lines, results)
  if (divisions.length > 0) return withDivisions(lines, divisions, results, field)
  const ranked = rankByRecord(lines, results)
  const none = new Map<string, Tie>()
  return {
    placement: {
      order: ranked.map((r) => r.line),
      ties: { division: none, divisionRivals: none, divisionWinners: none, wildCard: none, field: tieMap(ranked) },
      winnerIds: new Set(),
      guaranteed: new Set(),
      divisionRank: new Map(),
    },
  }
}

/** Every team's seed, 1 to N, under the league's rules (see the top of this file). */
export function playoffSeeding(
  teams: readonly SeedingTeam[],
  results: readonly SeedingResult[],
  field: PlayoffField = PLAYOFF_FIELD,
): SeedRow[] {
  return toRows(plan(teams, results, field).placement, field)
}

/** How the seeds were set, step by step; undefined for a league without divisions. */
export function seedingWalkthrough(
  teams: readonly SeedingTeam[],
  results: readonly SeedingResult[],
  field: PlayoffField = PLAYOFF_FIELD,
): SeedingWalkthrough | undefined {
  return plan(teams, results, field).walkthrough
}
