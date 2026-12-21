import type { Draft, DraftPick } from '@/data/types'

/** "1.04": round and pick in the round, as dynasty leagues write picks. */
export function pickLabel(pick: Pick<DraftPick, 'round' | 'pickInRound'>): string {
  return `${pick.round}.${String(pick.pickInRound).padStart(2, '0')}`
}

export const isTraded = (pick: DraftPick) => pick.rosterId !== pick.originalRosterId

/** Who ran a team at the time of a draft. */
export function draftManager(draft: Draft, rosterId: number): string | null {
  return draft.teams.find((t) => t.rosterId === rosterId)?.managerId ?? null
}

/** "Startup draft" or "Rookie draft". */
export const draftTitle = (draft: Draft) => (draft.kind === 'startup' ? 'Startup draft' : 'Rookie draft')
