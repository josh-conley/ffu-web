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
  return `${countWord(tie.teams.length)} teams finished ${record}, compared all at once, whatever their division: head to head as a record against the whole group, then points for, then the later first-round pick. A division winner is never seeded below a team from its own division.`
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

/** For each division winner the protection moved up: "Jacamart won Gold, so no Gold team is seeded above it." */
export function protectionLines(tie: SeedTie, name: Name, division: (id: number) => string): string[] {
  return tie.teams
    .filter((t) => t.lifted && t.divisionId !== undefined)
    .map((t) => `${name(t.memberId)} won ${division(t.divisionId!)}, so no ${division(t.divisionId!)} team is seeded above it.`)
}

/** The rule when a division's tie and the seeding tie are the same teams, shown once. */
export function sharedIntro(tie: SeedTie, division: string): string {
  return `${countWord(tie.teams.length)} ${division} teams finished ${recordLabel(tie.record)}, and no one else did: head to head among them, then points for, then the later first-round pick. That one order decides the ${division} title and their seeds.`
}

/** The rule for a division title tie, as it applied. */
export function divisionIntro(tie: Tie, division: string): string {
  return `${countWord(tie.teams.length)} ${division} teams finished ${recordLabel(tie.record)}, level for the ${division} title: head to head among them only, then points for, then the later first-round pick.`
}
