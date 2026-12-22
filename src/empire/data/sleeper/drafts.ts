import type { Draft, DraftKind, DraftPick, DraftTeam, SeasonDrafts } from '@/empire/data/types'
import { majorityPicker, type ResolveManager } from './managers'
import type { RawDraft, RawDraftPick } from './raw'

export interface RawDraftWithPicks {
  draft: RawDraft
  picks: RawDraftPick[]
}

function format(draft: RawDraft): Draft['format'] {
  if (draft.type === 'snake' || draft.type === 'linear') return draft.type
  throw new Error(`draft ${draft.draft_id}: unsupported draft type "${draft.type}"`)
}

/**
 * Draft slot → the roster that slot belongs to, from Sleeper's own map (ignoring the stray empty
 * key it sometimes carries). Nothing else can stand in for it: round one's picks name who MADE
 * each pick, which isn't the slot's owner once a first-rounder is traded.
 */
function slotRosters(draft: RawDraft, picks: readonly RawDraftPick[]): Map<number, number> {
  const map = new Map<number, number>()
  for (const [slot, rosterId] of Object.entries(draft.slot_to_roster_id ?? {})) {
    if (slot !== '' && rosterId !== null) map.set(Number(slot), rosterId)
  }
  if (map.size === 0 && picks.length > 0) throw new Error(`draft ${draft.draft_id}: has picks but no slot_to_roster_id`)
  return map
}

function pick(raw: RawDraftPick, teams: number, slots: Map<number, number>): DraftPick {
  const meta = raw.metadata
  const name = [meta.first_name, meta.last_name].filter(Boolean).join(' ')
  return {
    overall: raw.pick_no,
    round: raw.round,
    pickInRound: raw.pick_no - (raw.round - 1) * teams,
    rosterId: raw.roster_id,
    originalRosterId: slots.get(raw.draft_slot) ?? raw.roster_id,
    player: { id: raw.player_id, name: name || `Player ${raw.player_id}`, position: meta.position || '?', nflTeam: meta.team || null },
  }
}

/**
 * The teams in a draft, in slot order, each with who ran it at the time: whoever made most of its
 * picks, else the season's manager. They can differ: two 2019 originals traded teams after the
 * startup draft, so its picks belong to the other person's season (DECISIONS 2026-12-21).
 */
function draftTeams(slots: Map<number, number>, picks: readonly RawDraftPick[], resolve: ResolveManager, seasonManager: (rosterId: number) => string | null): DraftTeam[] {
  return [...slots.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, rosterId]) => {
      const picker = majorityPicker(picks.filter((p) => p.roster_id === rosterId))
      return { rosterId, managerId: (picker && resolve(picker)) ?? seasonManager(rosterId) }
    })
}

function normalizeDraft(raw: RawDraftWithPicks, kind: DraftKind, resolve: ResolveManager, seasonManager: (rosterId: number) => string | null): Draft {
  const { draft, picks } = raw
  const slots = slotRosters(draft, picks)
  const teams = draft.settings.teams ?? slots.size
  return {
    id: draft.draft_id,
    year: draft.season,
    kind,
    format: format(draft),
    rounds: draft.settings.rounds,
    startTime: draft.start_time ?? null,
    complete: draft.status === 'complete',
    teams: draftTeams(slots, picks, resolve, seasonManager),
    picks: picks.map((p) => pick(p, teams, slots)).sort((a, b) => a.overall - b.overall),
  }
}

/**
 * A season's drafts, oldest first. The dynasty's first season opened with its startup draft (every
 * roster built from scratch); every other draft is a rookie draft.
 */
export function normalizeSeasonDrafts(
  year: string,
  raw: readonly RawDraftWithPicks[],
  { firstSeason, resolve, seasonManager }: { firstSeason: boolean; resolve: ResolveManager; seasonManager: (rosterId: number) => string | null },
): SeasonDrafts {
  const ordered = [...raw].sort((a, b) => (a.draft.start_time ?? 0) - (b.draft.start_time ?? 0))
  const drafts = ordered.map((d, i) => normalizeDraft(d, firstSeason && i === 0 ? 'startup' : 'rookie', resolve, seasonManager))
  return { schemaVersion: 1, year, drafts }
}
