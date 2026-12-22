import type { Draft, DraftPick, DraftPlayer } from '@/empire/data/types'

/** A draft laid out as a board: one column per draft slot, one row per round. */
export interface DraftBoardLayout {
  /** The teams across the top, in slot order (the slot's original owner). */
  columns: number[]
  rounds: number[]
  /** The pick in a round's slot column, if one was made. */
  pickAt: (round: number, column: number) => DraftPick | undefined
}

/**
 * Each pick goes in the column of the slot it belonged to, whoever made it, so a column reads as
 * that slot's picks down the rounds (snake or linear alike) and a traded pick sits where it was
 * originally due.
 */
export function draftBoard(draft: Draft): DraftBoardLayout {
  const columns = draft.teams.map((t) => t.rosterId)
  const byCell = new Map<string, DraftPick>()
  for (const p of draft.picks) byCell.set(`${p.round}-${columns.indexOf(p.originalRosterId)}`, p)
  return {
    columns,
    rounds: Array.from({ length: draft.rounds }, (_, i) => i + 1),
    pickAt: (round, column) => byCell.get(`${round}-${column}`),
  }
}

/** "C. McCaffrey": a name short enough for a board cell (a defense keeps its team). */
export function shortPlayerName(player: DraftPlayer): string {
  if (player.position === 'DEF') return player.nflTeam ?? player.name
  const [first, ...rest] = player.name.trim().split(/\s+/)
  return rest.length === 0 || !first ? player.name : `${first[0]}. ${rest.join(' ')}`
}

const POS_ORDER = ['QB', 'RB', 'WR', 'TE', 'K', 'DEF']

/** Positions in the usual order, then anything else alphabetically (a second-chance PICK last). */
export function orderedPositions(positions: Iterable<string>): string[] {
  const rank = (p: string) => (POS_ORDER.includes(p) ? POS_ORDER.indexOf(p) : p === 'PICK' ? Infinity : POS_ORDER.length)
  return [...new Set(positions)].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
}

/** The positions a draft took. */
export const draftPositions = (draft: Draft): string[] => orderedPositions(draft.picks.map((p) => p.player.position))
