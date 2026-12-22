import type { BracketSource } from '@/empire/data'

/**
 * Where an undecided slot's team comes from, by the game's result. Sleeper's "winner" of a match is
 * the team that moves on, which in a toilet bowl is the one that LOST the game.
 */
export function sourceText(s: BracketSource | null, toilet: boolean): string {
  if (!s) return 'TBD'
  return `${(s.outcome === 'winner') !== toilet ? 'Winner' : 'Loser'} of M${s.match}`
}
