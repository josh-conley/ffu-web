import type { SeedRow, TiebreakStep } from '@/selectors'

/** The short names of the tiebreak steps, for the seed table's chip and the popover's table. */
export const STEP_LABEL: Record<TiebreakStep, string> = { h2h: 'H2H', points: 'PF', draft: 'Draft' }

/**
 * The chip on a team's row: what placed it in the tie its seed came from (or "Div" for a division
 * winner kept above its division mates), else what placed it in its division's tie. Undefined when it was in no tie.
 */
export function chipLabel(row: SeedRow): string | undefined {
  const own = row.tie?.teams.find((t) => t.memberId === row.memberId)
  if (own !== undefined) return own.lifted ? 'Div' : STEP_LABEL[own.step]
  const inDivision = row.divisionTie?.tie.teams.find((t) => t.memberId === row.memberId)
  return inDivision === undefined ? undefined : STEP_LABEL[inDivision.step]
}
