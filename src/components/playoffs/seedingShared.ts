import { nameForYear } from '@/config'
import type { TieContext, TiebreakStep } from '@/selectors'

// What the seed table and the walkthrough under it share: the short tiebreak labels, the step of
// the walkthrough each kind of tie is explained in, and how a team is named in the walkthrough.

export const STEP_LABEL: Record<TiebreakStep, string> = { h2h: 'H2H', points: 'PF', draft: 'Draft' }

export type WalkStep = 'divisions' | 'byes' | 'wildCards' | 'seeding' | 'consolation'

/** The walkthrough step that explains a tie found in `context`. */
export const STEP_FOR: Record<TieContext, WalkStep> = {
  division: 'divisions',
  divisionRivals: 'divisions',
  divisionWinners: 'byes',
  wildCard: 'wildCards',
  field: 'seeding',
}

/** The id of a walkthrough step's section, for the seed table's tie chips to jump to. */
export const stepId = (step: WalkStep) => `seeding-step-${step}`

/** What every part of the walkthrough needs to name teams, and which one to pick out. */
export interface WalkContext {
  year: string
  divisionName: (divisionId: number | undefined) => string | undefined
  /** The team whose tie chip was pressed: highlighted wherever it appears. */
  focusId: string | undefined
}

export const teamName = (memberId: string, year: string) => nameForYear(memberId, year) ?? memberId
