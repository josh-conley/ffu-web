import type { DraftPick, PickMove, SeasonData, SeasonDrafts } from '@/data/types'
import { finalPlaces } from './placements'

/**
 * What a traded pick turned out to be. `drafted`: the draft has happened, so the pick it became.
 * `slotted`: the draft hasn't, but the season that orders it has finished, so its slot is known.
 * `future`: neither yet.
 */
export type PickValue = { kind: 'drafted'; pick: DraftPick } | { kind: 'slotted'; round: number; pickInRound: number } | { kind: 'future' }

/**
 * A pick's value. Rookie draft order is the previous season's final standings, reversed: the
 * champion picks last in every round, the toilet bowl's last place first (Josh, 2026-12-21; true of
 * every rookie draft 2021-2026, with 2020 the one exception, see DECISIONS). A pick keeps its slot
 * whoever holds it: it's the ORIGINAL team's finish that counts.
 *
 * `drafts`: the pick's season's drafts, if held or under way. `previous`: the season before it.
 */
export function pickValue(move: Pick<PickMove, 'round' | 'originalRosterId'>, drafts: SeasonDrafts | undefined, previous: SeasonData | undefined): PickValue {
  const rookie = drafts?.drafts.find((d) => d.kind === 'rookie')
  const made = rookie?.picks.find((p) => p.round === move.round && p.originalRosterId === move.originalRosterId)
  if (made) return { kind: 'drafted', pick: made }
  const place = previous ? finalPlaces(previous).get(move.originalRosterId) : undefined
  if (previous && place !== undefined) return { kind: 'slotted', round: move.round, pickInRound: previous.teams.length + 1 - place }
  return { kind: 'future' }
}
