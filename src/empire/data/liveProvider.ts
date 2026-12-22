import { getSeasonEntry, managerBySleeperId } from '@/empire/config'
import type { EmpireDataProvider } from './provider'
import { sleeperGet } from './sleeperClient'
import {
  fetchRawDrafts,
  fetchRawSeason,
  fetchRawTransactions,
  normalizeLineups,
  normalizeSeason,
  normalizeSeasonDrafts,
  normalizeTransactions,
  trimPlayers,
  type RawPlayer,
  type RawSeason,
} from './sleeper'
import type { PlayerMap, SeasonData, SeasonDrafts, SeasonLineups, SeasonSummary, SeasonTransactions } from './types'

/**
 * How long one read of the live season serves every caller. Short enough that a 60s score poll
 * gets new numbers; long enough that the several components on a page asking for the season at
 * once share one round of requests.
 */
const SEASON_MAX_AGE_MS = 30_000

/** A live-season owner who isn't in config yet is shown by their Sleeper name, not dropped. */
const resolve = (sleeperUserId: string) => managerBySleeperId(sleeperUserId)?.id

function leagueId(year: string): string {
  const entry = getSeasonEntry(year)
  if (!entry) throw new Error(`No ${year} season in config/seasons.ts`)
  return entry.sleeperLeagueId
}

/**
 * The season in progress, read straight from Sleeper in the browser and normalized by the same
 * code the sync uses, so a page can't tell it from a synced season. Only the composite provider
 * (data/index.ts) uses this, and only for LIVE_YEAR.
 */
export class LiveProvider implements Omit<EmpireDataProvider, 'getSeasons' | 'getPlayers' | 'getSecondChanceDrafts'> {
  private raw: { year: string; at: number; promise: Promise<RawSeason> } | undefined
  private normalized = new WeakMap<RawSeason, SeasonData>()
  private playerDb: Promise<Record<string, RawPlayer>> | undefined

  private rawSeason(year: string): Promise<RawSeason> {
    if (this.raw?.year === year && Date.now() - this.raw.at < SEASON_MAX_AGE_MS) return this.raw.promise
    const entry = { year, at: Date.now(), promise: fetchRawSeason(sleeperGet, leagueId(year)) }
    entry.promise.catch(() => this.raw === entry && (this.raw = undefined))
    this.raw = entry
    return entry.promise
  }

  async summary(year: string): Promise<SeasonSummary> {
    return { year, status: (await this.getSeason(year)).status }
  }

  async getSeason(year: string): Promise<SeasonData> {
    const raw = await this.rawSeason(year)
    let season = this.normalized.get(raw)
    if (!season) {
      season = normalizeSeason(raw, resolve)
      this.normalized.set(raw, season)
    }
    return season
  }

  async getLineups(year: string): Promise<SeasonLineups> {
    const [raw, season] = await Promise.all([this.rawSeason(year), this.getSeason(year)])
    return normalizeLineups(year, raw.matchups, season.currentWeek ?? season.lastFinalWeek)
  }

  async getDrafts(year: string): Promise<SeasonDrafts> {
    const [raw, season, drafts] = await Promise.all([this.rawSeason(year), this.getSeason(year), fetchRawDrafts(sleeperGet, leagueId(year))])
    const seasonManager = (rosterId: number) => season.teams.find((t) => t.rosterId === rosterId)?.managerId ?? null
    const prev = raw.league.previous_league_id
    return normalizeSeasonDrafts(year, drafts, { firstSeason: !prev || prev === '0', resolve, seasonManager })
  }

  async getTransactions(year: string): Promise<SeasonTransactions> {
    return normalizeTransactions(year, await fetchRawTransactions(sleeperGet, leagueId(year)))
  }

  /**
   * Players the synced map doesn't have yet (picked up since the last sync), from Sleeper's full
   * player database. That's ~5 MB, so it's only ever read when such a player is on screen, and
   * once per visit.
   */
  async playersMissingFrom(known: PlayerMap, ids: readonly string[]): Promise<PlayerMap> {
    const missing = ids.filter((id) => !(id in known))
    if (missing.length === 0) return {}
    if (!this.playerDb) {
      this.playerDb = sleeperGet<Record<string, RawPlayer>>('/players/nfl', { final: true })
      this.playerDb.catch(() => (this.playerDb = undefined))
    }
    return trimPlayers(await this.playerDb, missing)
  }
}
