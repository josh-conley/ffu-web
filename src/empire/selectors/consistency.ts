import type { SeasonData } from '@/empire/data/types'
import { addRecords, teamResults } from './records'
import { playoffTeams } from './placements'
import { seeds } from './seeds'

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
  return [...problems, ...seedingDiscrepancies(season)]
}

const pair = (ids: readonly (number | null | undefined)[]) => [...ids].sort().join('-')

/**
 * Where Sleeper's brackets disagree with the bylaws' seeding (seeds.ts): the byes must be seeds 1
 * and 2, and round one 3 v 6 and 4 v 5. Checked once the six-team bracket is drawn.
 */
export function seedingDiscrepancies(season: SeasonData): string[] {
  const rounds = season.brackets.winners
  // The bylaws' bracket: six teams, two byes. Anything else (no bracket yet) has nothing to check.
  if (playoffTeams(season).size !== 6) return []
  const bySeed = new Map([...seeds(season)].map(([rosterId, seed]) => [seed, rosterId]))
  const byes = rounds.filter((m) => m.round === 2).flatMap((m) => m.rosterIds.filter((id, i) => id !== null && m.sources[i] === null))
  const firstRound = rounds.filter((m) => m.round === 1).map((m) => pair(m.rosterIds)).sort()
  const expectedFirst = [pair([bySeed.get(3), bySeed.get(6)]), pair([bySeed.get(4), bySeed.get(5)])].sort()
  const problems: string[] = []
  if (pair(byes) !== pair([bySeed.get(1), bySeed.get(2)])) problems.push(`${season.year}: byes went to rosters ${byes.join(', ')}, the bylaws give them to ${bySeed.get(1)} and ${bySeed.get(2)}`)
  if (firstRound.join() !== expectedFirst.join()) problems.push(`${season.year}: round one is ${firstRound.join(' and ')}, the bylaws make it ${expectedFirst.join(' and ')}`)
  return problems
}
