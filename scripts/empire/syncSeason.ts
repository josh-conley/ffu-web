import { getSeasonEntry, managerBySleeperId } from '@/empire/config'
import { fetchRawDrafts, fetchRawSeason, normalizeLineups, normalizeSeason, normalizeSeasonDrafts, normalizeTransactions, type RawSeason } from '@/empire/data/sleeper'
import type { SeasonData, SeasonDrafts, SeasonLineups, SeasonTransactions } from '@/empire/data/types'
import { sleeperGet } from './sleeperNode.ts'

export interface SyncedSeason {
  season: SeasonData
  lineups: SeasonLineups
  drafts: SeasonDrafts
  transactions: SeasonTransactions
}

/**
 * The sync never guesses an identity: every Sleeper account in a season must be in
 * config/managers.ts. This resolver records the ones that aren't, so the run can stop and say
 * exactly what to add.
 */
function strictResolver() {
  const missing = new Set<string>()
  const resolve = (sleeperUserId: string) => {
    const id = managerBySleeperId(sleeperUserId)?.id
    if (!id) missing.add(sleeperUserId)
    return id
  }
  return { resolve, missing }
}

async function unregisteredError(year: string, missing: Set<string>, raw: RawSeason): Promise<Error> {
  const lines = await Promise.all(
    [...missing].map(async (sid) => {
      const name = raw.users.find((u) => u.user_id === sid)?.display_name ?? (await sleeperGet<{ display_name: string } | null>(`/user/${sid}`))?.display_name ?? sid
      return `  { id: '${name.toLowerCase().replace(/[^a-z0-9]+/g, '')}', firstName: null, lastInitial: null, sleeperName: '${name}', sleeperUserIds: ['${sid}'] },`
    }),
  )
  return new Error(`${year}: Sleeper accounts not in src/config/managers.ts. Add:\n${lines.join('\n')}`)
}

/** One season, pulled from Sleeper and normalized into the four files the site reads. */
export async function syncSeason(year: string): Promise<SyncedSeason> {
  const entry = getSeasonEntry(year)
  if (!entry) throw new Error(`no season ${year} in config/seasons.ts`)
  const raw = await fetchRawSeason(sleeperGet, entry.sleeperLeagueId, { withEvidence: true })
  const { resolve, missing } = strictResolver()
  const season = normalizeSeason(raw, resolve)
  const seasonManager = (rosterId: number) => season.teams.find((t) => t.rosterId === rosterId)?.managerId ?? null
  const firstSeason = !raw.league.previous_league_id || raw.league.previous_league_id === '0'
  const drafts = normalizeSeasonDrafts(year, await fetchRawDrafts(sleeperGet, entry.sleeperLeagueId), { firstSeason, resolve, seasonManager })
  if (missing.size > 0) throw await unregisteredError(year, missing, raw)
  return {
    season,
    lineups: normalizeLineups(year, raw.matchups, season.currentWeek ?? season.lastFinalWeek),
    drafts,
    transactions: normalizeTransactions(year, raw.transactions),
  }
}
