import type { PlayerMap, SeasonData, SeasonDrafts, SeasonLineups, SeasonSummary, SeasonTransactions, SecondChanceDraft } from './types'

/**
 * THE data boundary. Everything above the data layer reads through this, in domain terms (a
 * season, its lineups, its drafts), never a path or a Sleeper endpoint. Two implementations sit
 * behind it, wired in data/index.ts: the synced static files, and Sleeper itself for the season in
 * progress. Both return the same shapes from the same normalizers.
 */
export interface EmpireDataProvider {
  /** Every season there is data for, oldest first. */
  getSeasons(): Promise<SeasonSummary[]>
  getSeason(year: string): Promise<SeasonData>
  /** Every team's lineup and roster, week by week. */
  getLineups(year: string): Promise<SeasonLineups>
  getDrafts(year: string): Promise<SeasonDrafts>
  getTransactions(year: string): Promise<SeasonTransactions>
  /**
   * Names and positions for player ids. Covers every player the synced files mention; pass the
   * ids you're about to show and any newer ones (a live week's waiver pickup) are looked up too.
   */
  getPlayers(ids?: readonly string[]): Promise<PlayerMap>
  /** Every second-chance draft (league-supplied, not from Sleeper), oldest first. */
  getSecondChanceDrafts(): Promise<SecondChanceDraft[]>
}
