// The Sleeper → domain mapping, in one place for both of its callers: the sync script (Node, writes
// public/data) and the live provider (browser, the season in progress). See DECISIONS 2026-12-21.
export { fetchRawSeason, fetchRawDrafts, fetchRawTransactions, type SleeperGet } from './fetch'
export { normalizeSeason } from './season'
export { normalizeLineups } from './lineups'
export { normalizeSeasonDrafts, type RawDraftWithPicks } from './drafts'
export { normalizeTransactions } from './transactions'
export { referencedPlayerIds, trimPlayers } from './players'
export type { ResolveManager } from './managers'
export type { RawPlayer, RawSeason } from './raw'
