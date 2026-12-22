import type { BracketMatch, BracketSource } from '@/empire/data/types'
import type { RawBracketMatch } from './raw'

function source(from: RawBracketMatch['t1_from']): BracketSource | null {
  if (from?.w !== undefined) return { match: from.w, outcome: 'winner' }
  if (from?.l !== undefined) return { match: from.l, outcome: 'loser' }
  return null
}

/** Sleeper's bracket as the domain's, ordered by round then match. */
export function normalizeBracket(raw: readonly RawBracketMatch[]): BracketMatch[] {
  return raw
    .map((m) => ({
      round: m.r,
      match: m.m,
      rosterIds: [m.t1 ?? null, m.t2 ?? null] as [number | null, number | null],
      sources: [source(m.t1_from), source(m.t2_from)] as [BracketSource | null, BracketSource | null],
      winner: m.w ?? null,
      loser: m.l ?? null,
      place: m.p ?? null,
    }))
    .sort((a, b) => a.round - b.round || a.match - b.match)
}

/** How many rounds the playoffs run: the bracket's last round. */
export function bracketRounds(raw: readonly RawBracketMatch[]): number {
  return raw.reduce((max, m) => Math.max(max, m.r), 0)
}
