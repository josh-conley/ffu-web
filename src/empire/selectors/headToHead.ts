import type { SeasonData, TeamRecord } from '@/empire/data/types'
import { weekStatus } from './weeks'

export interface HeadToHeadRow {
  opponentId: string
  record: TeamRecord
  /** Of those, playoff games (the winners bracket). */
  playoffs: TeamRecord
  pointsFor: number
  pointsAgainst: number
}

const blank = (opponentId: string): HeadToHeadRow => ({
  opponentId,
  record: { wins: 0, losses: 0, ties: 0 },
  playoffs: { wins: 0, losses: 0, ties: 0 },
  pointsFor: 0,
  pointsAgainst: 0,
})

function tally(r: TeamRecord, mine: number, theirs: number) {
  if (mine > theirs) r.wins++
  else if (mine < theirs) r.losses++
  else r.ties++
}

/**
 * A manager's games against every other manager, by who ran each team at the time (not by
 * roster: a franchise that changed hands is a different opponent). Final games only, regular
 * season and bracket games alike; the median game has no opponent, so it isn't here.
 */
export function headToHead(seasons: readonly SeasonData[], managerId: string): HeadToHeadRow[] {
  const rows = new Map<string, HeadToHeadRow>()
  for (const season of seasons) {
    const managerOf = new Map(season.teams.map((t) => [t.rosterId, t.managerId]))
    for (const game of season.games) {
      if (weekStatus(season, game.week) !== 'final') continue
      const [a, b] = game.sides
      const mine = managerOf.get(a.rosterId) === managerId ? a : managerOf.get(b.rosterId) === managerId ? b : undefined
      const theirs = mine === a ? b : a
      const opponentId = managerOf.get(theirs.rosterId)
      if (!mine || !opponentId || opponentId === managerId) continue
      const row = rows.get(opponentId) ?? blank(opponentId)
      tally(row.record, mine.points, theirs.points)
      if (game.kind === 'playoff') tally(row.playoffs, mine.points, theirs.points)
      row.pointsFor += mine.points
      row.pointsAgainst += theirs.points
      rows.set(opponentId, row)
    }
  }
  return [...rows.values()]
}
