import type { Draft, DraftPick, SeasonData } from '@/empire/data/types'
import { teamLabel, teamOf } from './names'
import { ordinal } from '@/empire/lib/format'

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

/** Who ran a team at the draft: whoever made most of its picks (in 2019 two managers swapped teams after the startup), else that season's manager. */
export function drafterOf(season: SeasonData, draft: Draft, rosterId: number): string | null {
  return draftManager(draft, rosterId) ?? season.teams.find((t) => t.rosterId === rosterId)?.managerId ?? null
}

/** A team as of the draft, as text: its name that season, else its drafter's Sleeper name. */
export function teamAtDraft(season: SeasonData, draft: Draft, rosterId: number): string {
  if (!season.teams.some((t) => t.rosterId === rosterId)) return `Roster ${rosterId}`
  return teamLabel(season.year, teamOf(season, rosterId), drafterOf(season, draft, rosterId))
}

/** A pick's name: "2026 1.01" when its slot is known, else "2027 1st round". */
export function pickName(pick: { season: string; round: number; pickInRound: number | null }): string {
  return pick.pickInRound !== null ? `${pick.season} ${pickLabel({ round: pick.round, pickInRound: pick.pickInRound })}` : `${pick.season} ${ordinal(pick.round)} round`
}

/**
 * Who holds a team's first-round pick in the next rookie draft (the one its final place this season
 * decides: draft order is the standings reversed). The team itself unless Sleeper lists it as traded.
 */
export function nextFirstHolder(season: SeasonData, rosterId: number): number {
  const next = String(Number(season.year) + 1)
  return season.tradedPicks.find((p) => p.season === next && p.round === 1 && p.originalRosterId === rosterId)?.ownerRosterId ?? rosterId
}
