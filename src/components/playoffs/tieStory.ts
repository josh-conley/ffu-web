import { headToHeadPct, type TieStage, type TieStep, type TieTeam } from '@/selectors'
import { formatPoints, ordinal, recordLabel } from '../format'

// The words for the tiebreak popover: what each step of a level group decided, and how. Kept apart
// from the component so the sentences can be tested on their own.

type Name = (id: string) => string
type DivisionName = (divisionId: number) => string

/** "A", "A and B", "A, B and C". */
export const list = (names: readonly string[]) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)

const COUNT = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight']
export const countWord = (n: number) => COUNT[n] ?? String(n)

export function stageLabel(stage: TieStage, division: DivisionName): string {
  if (stage.kind === 'divisionTitle') return `${division(stage.divisionId)} title`
  if (stage.kind === 'division') return `${division(stage.divisionId)}, behind the winner`
  if (stage.kind === 'byes') return 'Byes'
  if (stage.kind === 'wildCard') return `Wild card ${stage.n}`
  return `Seed ${stage.n}`
}

/** "Gold title: A, B and C", "Wild card 3: A v B". */
export function stepTitle(step: TieStep, name: Name, division: DivisionName): string {
  const names = step.level.map(name)
  return `${stageLabel(step.stage, division)}: ${names.length === 2 ? names.join(' v ') : list(names)}`
}

/** Runs of teams level on head to head, in the order placed. */
function tiers(teams: readonly TieTeam[]): TieTeam[][] {
  const out: TieTeam[][] = []
  for (const team of teams) {
    const last = out.at(-1)
    if (last !== undefined && headToHeadPct(last[0]!.headToHead) === headToHeadPct(team.headToHead)) last.push(team)
    else out.push([team])
  }
  return out
}

/** "Raging and Minutemen level on it, so points for ordered them (Raging 1,680.90, Minutemen 1,552.50)." */
function levelTier(tier: readonly TieTeam[], name: Name): string {
  const draft = tier.some((t) => t.step === 'draft')
  const detail = tier
    .map((t) => `${name(t.memberId)} ${formatPoints(t.pointsFor)}${draft && t.draftSlot !== undefined ? `, picked ${ordinal(t.draftSlot)}` : ''}`)
    .join('; ')
  const by = draft ? 'points for, then the later first-round pick,' : 'points for'
  return `${list(tier.map((t) => name(t.memberId)))} level on it, so ${by} ordered them (${detail}).`
}

/** How a step ordered its teams: their head-to-head records, then whatever settled those still level. */
export function stepHow(step: TieStep, steps: readonly TieStep[], name: Name): string {
  if (step.carried) {
    const from = steps.findIndex((s) => !s.carried && s.tie.teams === step.tie.teams)
    return `Still level from ${from === -1 ? 'an earlier tie' : `step ${from + 1}`}, so that order holds.`
  }
  const teams = step.tie.teams
  const records = teams.map((t) => `${name(t.memberId)} ${recordLabel(t.headToHead)}`).join(', ')
  const level = tiers(teams).filter((t) => t.length > 1)
  return [`Head to head: ${records}.`, ...level.map((t) => levelTier(t, name))].join(' ')
}
