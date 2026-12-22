// Public API of the config layer. Identity + season-registry lookups over the (regenerable)
// MEMBERS/SEASONS data. Platform IDs stay inside this layer: `memberBySleeperId` is the only
// place that translates a platform account, and it exists for the data layer (static provider,
// live Sleeper fetch) and migration alone.

import type { Member, Owner, SeasonMeta, Tier } from './types'
import { MEMBERS } from './members'
import { SEASONS } from './seasons'
import { OWNERS } from './owners'
import { LIVE_LEAGUE_IDS } from './liveSeason'

const TIER_ORDER: Record<Tier, number> = { PREMIER: 0, MASTERS: 1, NATIONAL: 2 }

/** A tier's place in promotion/relegation order: 0 is the top (Premier). */
export const tierRank = (tier: Tier): number => TIER_ORDER[tier]

/** Whether a tier has one below it to be relegated to (National, the bottom, doesn't). */
export const canBeRelegated = (tier: Tier): boolean => TIER_ORDER[tier] < Math.max(...Object.values(TIER_ORDER))

/** Whether a tier has one above it to be promoted to (Premier, the top, doesn't). */
export const canBePromoted = (tier: Tier): boolean => TIER_ORDER[tier] > 0

const byFfuId = new Map<string, Member>(MEMBERS.map((m) => [m.ffuId, m]))
const ownersById = new Map<string, Owner>(OWNERS.map((o) => [o.id, o]))
const bySleeper = new Map<string, Member>()
for (const m of MEMBERS) {
  for (const id of m.platformIds.sleeper ?? []) bySleeper.set(id, m)
}

export function getMember(ffuId: string): Member | undefined {
  return byFfuId.get(ffuId)
}

/** The team name used in a given season (historical override, else current name). */
export function nameForYear(ffuId: string, year: string): string | undefined {
  const member = byFfuId.get(ffuId)
  return member?.historicalNames?.[year] ?? member?.name
}

export interface FormerName {
  name: string
  /** Seasons it was used, ascending. */
  years: string[]
}

/**
 * Names a franchise has gone by other than its current one, most recently used first. Several
 * seasons under one old name collapse into a single entry, and a `historicalNames` year that
 * merely restates the current name (used to pin a name across a rename) is not "former".
 */
export function formerNames(ffuId: string): FormerName[] {
  const member = byFfuId.get(ffuId)
  if (member?.historicalNames === undefined) return []
  const byName = new Map<string, string[]>()
  for (const [year, name] of Object.entries(member.historicalNames)) {
    if (name === member.name) continue
    byName.set(name, [...(byName.get(name) ?? []), year])
  }
  return [...byName]
    .map(([name, years]) => ({ name, years: years.sort() }))
    .sort((a, b) => (b.years.at(-1) ?? '').localeCompare(a.years.at(-1) ?? ''))
}

/** Data-layer/migration use only (static provider + data/liveSleeper) — resolve a Sleeper account
 *  id to its franchise. Components/selectors never see platform ids. */
export function memberBySleeperId(sleeperId: string): Member | undefined {
  return bySleeper.get(sleeperId)
}

export function getSeasonMeta(tier: Tier, year: string): SeasonMeta | undefined {
  return SEASONS.find((s) => s.tier === tier && s.year === year)
}

/**
 * Tiers that exist in a year, in promotion/relegation order. Falls back to the LIVE season's
 * configured leagues for a year that hasn't been backfilled into SEASONS yet — otherwise the season
 * currently being played would report no tiers at all, and any picker offering it would be stuck on
 * Premier.
 */
export function tiersForYear(year: string): Tier[] {
  const played = SEASONS.filter((s) => s.year === year).map((s) => s.tier)
  const tiers = played.length > 0 ? played : Object.keys(LIVE_LEAGUE_IDS[year] ?? {}) as Tier[]
  return tiers.sort((a, b) => TIER_ORDER[a] - TIER_ORDER[b])
}

export function getOwner(ownerId: string): Owner | undefined {
  return ownersById.get(ownerId)
}

/**
 * "First L." when a last initial is present, else just the first name. Last initials are only
 * stored in OWNERS for shared first names (e.g. two Tylers), so they appear only where needed.
 */
function displayOwner(owner: Owner): string {
  return owner.lastInitial !== '' ? `${owner.firstName} ${owner.lastInitial}.` : owner.firstName
}

/**
 * Display names of a member's owners (primary first), e.g. ["Josh"] or ["Tyler H."]. Empty if
 * unknown yet — placeholder owners (blank `firstName`) are skipped so the UI shows "—".
 */
export function ownerNames(ffuId: string): string[] {
  const member = byFfuId.get(ffuId)
  if (member === undefined) return []
  return [...member.owners]
    .sort((a, b) => (a.role === 'primary' ? -1 : 0) - (b.role === 'primary' ? -1 : 0))
    .map((o) => ownersById.get(o.ownerId))
    .filter((o): o is Owner => o !== undefined && o.firstName !== '')
    .map(displayOwner)
}

export { MEMBERS, SEASONS, OWNERS }
export type { Member, Owner, SeasonMeta, Tier, Era, OwnerRole, MemberOwner } from './types'
export { seasonLength, playoffWeeks, regularSeasonWeeks, PLAYOFF_FIELD } from './eras'
export { getPrizeSchedule } from './prizes'
export type { SeasonPrizeSchedule, TierPrizeSchedule, CrossUnionSchedule, CrossLeagueSchedule, CupPrizeSchedule } from './prizes'
export { LIVE_LEAGUE_IDS }
export { PREVIEW_BUILD } from './preview'
export type { PreviewBuild } from './preview'
export { CUP_NAME, CUP_YEAR, CUP_INAUGURAL_YEAR, CUP_FIELD_SIZE, CUP_ACCENT, CUP_DISCORD_ROLE, CUP_ROUND_RULES, isCupRoundKey, CUP_PICKEM_POINTS, CUP_PICKEM_API } from './cup'
export type { CupRoundKey } from './cup'
