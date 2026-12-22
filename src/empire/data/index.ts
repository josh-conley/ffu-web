// The data layer's public face and its wiring: the one provider everything reads through.
import { LIVE_YEAR } from '@/empire/config'
import { LiveProvider } from './liveProvider'
import type { EmpireDataProvider } from './provider'
import { StaticProvider } from './staticProvider'
import type { PlayerMap, SeasonDrafts, SeasonLineups, SeasonSummary, SeasonTransactions, SeasonData, SecondChanceDraft } from './types'

/**
 * Synced files for every season but the live one, which comes straight from Sleeper (see
 * LIVE_YEAR in config/seasons.ts). Once that season ends and is synced, LIVE_YEAR goes null and
 * the whole site is static.
 */
export class EmpireProvider implements EmpireDataProvider {
  private readonly files: StaticProvider
  private readonly live: LiveProvider
  private readonly liveYear: string | null

  constructor(files: StaticProvider, live: LiveProvider, liveYear: string | null) {
    this.files = files
    this.live = live
    this.liveYear = liveYear
  }

  private isLive = (year: string) => year === this.liveYear

  /** The synced seasons, with the live one's status as Sleeper has it now (and the live one added, if it's too new to have been synced). */
  async getSeasons(): Promise<SeasonSummary[]> {
    const synced = await this.files.getSeasons()
    if (!this.liveYear) return synced
    const live = await this.live.summary(this.liveYear)
    return [...synced.filter((s) => s.year !== live.year), live].sort((a, b) => a.year.localeCompare(b.year))
  }

  getSeason(year: string): Promise<SeasonData> {
    return this.isLive(year) ? this.live.getSeason(year) : this.files.getSeason(year)
  }

  getLineups(year: string): Promise<SeasonLineups> {
    return this.isLive(year) ? this.live.getLineups(year) : this.files.getLineups(year)
  }

  getDrafts(year: string): Promise<SeasonDrafts> {
    return this.isLive(year) ? this.live.getDrafts(year) : this.files.getDrafts(year)
  }

  getTransactions(year: string): Promise<SeasonTransactions> {
    return this.isLive(year) ? this.live.getTransactions(year) : this.files.getTransactions(year)
  }

  /** League-supplied, so always the file, live year included. */
  getSecondChanceDrafts(): Promise<SecondChanceDraft[]> {
    return this.files.getSecondChanceDrafts()
  }

  async getPlayers(ids: readonly string[] = []): Promise<PlayerMap> {
    const known = await this.files.getPlayers()
    if (!this.liveYear || ids.length === 0) return known
    const extra = await this.live.playersMissingFrom(known, ids)
    return Object.keys(extra).length === 0 ? known : { ...known, ...extra }
  }
}

export const provider: EmpireDataProvider = new EmpireProvider(new StaticProvider(), new LiveProvider(), LIVE_YEAR)

export type { EmpireDataProvider } from './provider'
export type * from './types'
