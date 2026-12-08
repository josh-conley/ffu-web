import { headToHeadPct, type SeedTie, type Tie, type TieTeam } from '@/selectors'
import { recordLabel } from '../format'

// The words for the tiebreak popover, kept apart from the component so they can be tested alone.

type Name = (id: string) => string

/** "A", "A and B", "A, B and C". */
export const list = (names: readonly string[]) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)

const COUNT = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
const countWord = (n: number) => COUNT[n] ?? String(n)

/** The rule, as it applied to this tie. */
export function tieIntro(tie: SeedTie): string {
  const record = recordLabel(tie.record)
  if (tie.stage === 'byes') {
    return `${countWord(tie.teams.length)} division winners finished ${record}, compared for the byes: head to head against each other, then points for, then the later first-round pick.`
  }
  return `${countWord(tie.teams.length)} teams finished ${record}, compared all at once: head to head as a record against the whole group, then points for, then the later first-round pick. If that order contradicts a division's own standings, the whole group goes to points for instead, each division winner kept above its division mates.`
}

/** Runs of teams level on head to head, in the order the tie placed them. */
function tiers<T extends TieTeam>(teams: readonly T[]): T[][] {
  const out: T[][] = []
  for (const team of teams) {
    const last = out.at(-1)
    if (last !== undefined && headToHeadPct(last[0]!.headToHead) === headToHeadPct(team.headToHead)) last.push(team)
    else out.push([team])
  }
  return out
}

/** For each run level on head to head: "Raging and Minutemen were level on head to head (2-3), so points for put them in that order." */
export function levelLines(teams: readonly TieTeam[], name: Name): string[] {
  return tiers(teams)
    .filter((tier) => tier.length > 1)
    .map((tier) => {
      const by = tier.some((t) => t.step === 'draft') ? 'points for, then the later first-round pick,' : 'points for'
      return `${list(tier.map((t) => name(t.memberId)))} were level on head to head (${recordLabel(tier[0]!.headToHead)}), so ${by} put them in that order.`
    })
}

/**
 * Why a tie went to points for: each place the all-at-once order contradicted a division's own
 * standings, then what happened instead.
 */
export function circularLines(tie: SeedTie, name: Name, division: (id: number) => string): string[] {
  const compared = tie.compared.map((id) => tie.teams.find((t) => t.memberId === id)!)
  const clashes = compared.flatMap((ahead, i) =>
    compared
      .slice(i + 1)
      .filter((behind) => ahead.divisionId !== undefined && behind.divisionId === ahead.divisionId && behind.divisionRank < ahead.divisionRank)
      .map((behind) => `${name(ahead.memberId)} was ahead of ${name(behind.memberId)} against the group, but ${name(behind.memberId)} finished above ${name(ahead.memberId)} in ${division(behind.divisionId!)}.`),
  )
  const lifted = tie.teams.filter((t) => t.lifted)
  return [
    ...clashes,
    'That is circular, so the whole group goes to points for.',
    ...lifted.map((t) => `${name(t.memberId)} won ${division(t.divisionId!)}, so it stays above its division mates.`),
  ]
}

/** The rule when a division's tie and the seeding tie are the same teams, shown once. */
export function sharedIntro(tie: SeedTie, division: string): string {
  return `${countWord(tie.teams.length)} ${division} teams finished ${recordLabel(tie.record)}, and no one else did: head to head among them, then points for, then the later first-round pick. That one order sets both the ${division} standings and their seeds.`
}

/** The rule for a division's own tiebreak, as it applied. */
export function divisionIntro(tie: Tie, division: string): string {
  return `${countWord(tie.teams.length)} ${division} teams finished ${recordLabel(tie.record)}, ordered within ${division} first: head to head among them only, then points for, then the later first-round pick.`
}
