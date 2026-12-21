import type { SeasonData } from '@/data/types'
import { addRecords, teamResults } from './records'

/** How far the stored points may drift from the games' sum before it's worth a look. */
const POINTS_TOLERANCE = 5

/**
 * Where a season's stored facts disagree with what its games derive. Records must match exactly:
 * a mismatch means the median model or the game data is wrong. Points may drift slightly (stat
 * corrections Sleeper applied to the games after the totals were frozen), so only a bigger gap is
 * reported. Only meaningful once the regular season is final.
 */
export function seasonDiscrepancies(season: SeasonData): string[] {
  if (season.lastFinalWeek < season.regularSeasonWeeks) return []
  const results = teamResults(season)
  const problems: string[] = []
  for (const team of season.teams) {
    const r = results.get(team.rosterId)
    if (!r) continue
    const derived = addRecords(r.h2h, r.median)
    const { wins, losses, ties } = team.record
    if (derived.wins !== wins || derived.losses !== losses || derived.ties !== ties) {
      problems.push(`${season.year} roster ${team.rosterId}: Sleeper says ${wins}-${losses}-${ties}, games say ${derived.wins}-${derived.losses}-${derived.ties}`)
    }
    if (Math.abs(r.pointsFor - team.pointsFor) > POINTS_TOLERANCE) {
      problems.push(`${season.year} roster ${team.rosterId}: Sleeper says ${team.pointsFor} points, games sum to ${r.pointsFor.toFixed(2)}`)
    }
  }
  return problems
}
