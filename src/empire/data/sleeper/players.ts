import type { PlayerMap, SeasonDrafts, SeasonLineups, SeasonTransactions } from '@/empire/data/types'
import type { RawPlayer } from './raw'

/** Every player id a season's files mention, so the player map can carry just those. */
export function referencedPlayerIds(lineups: SeasonLineups, drafts: SeasonDrafts, transactions: SeasonTransactions): Set<string> {
  const ids = new Set<string>()
  for (const week of lineups.weeks) {
    for (const team of week.teams) for (const p of [...team.starters, ...team.bench]) if (p.playerId) ids.add(p.playerId)
  }
  for (const draft of drafts.drafts) for (const p of draft.picks) ids.add(p.player.id)
  for (const t of transactions.transactions) for (const m of t.players) ids.add(m.playerId)
  return ids
}

export function playerName(raw: RawPlayer, id: string): string {
  return raw.full_name || [raw.first_name, raw.last_name].filter(Boolean).join(' ') || `Player ${id}`
}

/**
 * Sleeper's full player database (~5 MB) cut down to the given ids. An id Sleeper no longer has
 * is left out; callers fall back to whatever name they hold (a draft pick keeps its own).
 */
export function trimPlayers(all: Record<string, RawPlayer>, ids: Iterable<string>): PlayerMap {
  const out: PlayerMap = {}
  for (const id of [...ids].sort((a, b) => Number(a) - Number(b) || a.localeCompare(b))) {
    const raw = all[id]
    if (raw) out[id] = { name: playerName(raw, id), position: raw.position ?? '?', team: raw.team ?? null }
  }
  return out
}
