import type { SeasonData } from '@/empire/data/types'
import { playedBrackets } from './playedBrackets'
import { championOf, playoffTeams } from './placements'

// League rule (Josh, 2026-12-22): a champion who wins again the next year ends the league. So the
// defending champion's run is each season's biggest stake. It follows the MANAGER ("if he wins
// again"), not the franchise: a champion who leaves doesn't hand the crown to his roster's new
// manager.

/** This season's roster of last season's champion; null with no previous season, no champion yet, or the champion gone. */
export function reigningChampion(previous: SeasonData | undefined, season: SeasonData): number | null {
  if (!previous) return null
  const champion = championOf(previous)
  const managerId = previous.teams.find((t) => t.rosterId === champion)?.managerId
  if (!managerId) return null
  return season.teams.find((t) => t.managerId === managerId)?.rosterId ?? null
}

/** Where the defending champion's bid for a second straight title stands. */
export type RepeatBid = 'alive' | 'out' | 'repeated'

export function repeatBid(season: SeasonData, champion: number): RepeatBid {
  const winner = championOf(season)
  if (winner !== null) return winner === champion ? 'repeated' : 'out'
  // Before the bracket is set nobody is out; once it is, missing it or losing in it ends the bid.
  const field = playoffTeams(season)
  if (field.size > 0 && !field.has(champion)) return 'out'
  return playedBrackets(season).winners.some((m) => m.loser === champion) ? 'out' : 'alive'
}
