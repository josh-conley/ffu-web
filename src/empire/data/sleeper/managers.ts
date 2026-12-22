import type { ManagerSource } from '@/empire/data/types'
import type { RawDraftPick, RawRoster, RawTransaction, RawUser } from './raw'

/** Maps a Sleeper account to its managerId (config/managers.ts), or undefined if unregistered. */
export type ResolveManager = (sleeperUserId: string) => string | undefined

export interface ManagerResolution {
  managerId: string | null
  source: ManagerSource
  ownerName: string | null
}

/**
 * The account that made most of these picks, if one made more than half of them. Sleeper records
 * an empty `picked_by` for picks nobody made (an orphaned team on autopick), and other managers
 * sometimes pick for an absent one, so a bare majority of the non-empty ones isn't enough: the
 * 2019 rookie draft has a vacant roster whose only named pick was the commissioner's.
 */
export function majorityPicker(picks: readonly RawDraftPick[]): string | undefined {
  const counts = new Map<string, number>()
  for (const p of picks) counts.set(p.picked_by, (counts.get(p.picked_by) ?? 0) + 1)
  for (const [user, n] of counts) if (user !== '' && n * 2 > picks.length) return user
  return undefined
}

/** Who filed the roster's most recent waiver or free-agent move (claims that failed count too). */
function latestMover(rosterId: number, transactions: readonly RawTransaction[]): string | undefined {
  let latest: RawTransaction | undefined
  for (const t of transactions) {
    const own = (t.type === 'waiver' || t.type === 'free_agent') && t.roster_ids.length === 1 && t.roster_ids[0] === rosterId
    if (own && (!latest || t.created > latest.created)) latest = t
  }
  return latest?.creator
}

function fromAccount(sleeperUserId: string, source: ManagerSource, resolve: ResolveManager, ownerName: string | null): ManagerResolution {
  const managerId = resolve(sleeperUserId)
  return managerId ? { managerId, source, ownerName } : { managerId: null, source: 'unregistered', ownerName }
}

/**
 * Who ran a roster in a season. Sleeper's roster owner when it lists one. When it doesn't (the
 * manager left the league after the season, which unlinks them from its archive), the evidence
 * the league kept: whoever made the roster's latest moves, else whoever made most of its picks.
 * Each answer records which of those it came from, so the site can say when it's inferred.
 */
export function resolveRosterManager(
  roster: RawRoster,
  evidence: { users: readonly RawUser[]; transactions: readonly RawTransaction[]; draftPicks: readonly RawDraftPick[] },
  resolve: ResolveManager,
): ManagerResolution {
  if (roster.owner_id) {
    const user = evidence.users.find((u) => u.user_id === roster.owner_id)
    return fromAccount(roster.owner_id, 'owner', resolve, user?.display_name ?? null)
  }
  const mover = latestMover(roster.roster_id, evidence.transactions)
  if (mover) return fromAccount(mover, 'moves', resolve, null)
  const picker = majorityPicker(evidence.draftPicks.filter((p) => p.roster_id === roster.roster_id))
  if (picker) return fromAccount(picker, 'draft', resolve, null)
  return { managerId: null, source: 'vacant', ownerName: null }
}
