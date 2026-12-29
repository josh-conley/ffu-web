import { getMember } from '@/config'
import type { SeasonData } from '@/data'
import { weeklyScoreMaps } from './pairRecords'

// All-play head-to-head grid: every team in a scope against every other, as if they played each
// other every week. A cell is the row team's record from comparing the pair's regular-season
// scores in the weeks BOTH had a score (same year and week). It ignores the actual schedule and
// includes cross-league weeks when both tiers' seasons are in scope — all-play across the Union.

export interface AllPlayRecord {
  wins: number
  losses: number
  ties: number
}

export interface AllPlayGrid {
  /** Every team in the scope, alphabetically by current team name. */
  teams: string[]
  /** `records.get(a)?.get(b)` is a's all-play record against b (no self entry). */
  records: Map<string, Map<string, AllPlayRecord>>
  /** Each team's total across every opponent in the scope. */
  totals: Map<string, AllPlayRecord>
  /** Distinct regular-season weeks represented in the scope (year + week). */
  weeks: number
}

const blank = (): AllPlayRecord => ({ wins: 0, losses: 0, ties: 0 })

const teamName = (memberId: string): string => getMember(memberId)?.name ?? memberId

/** Count one week's result from both sides of a pair. */
function tally(a: AllPlayRecord, b: AllPlayRecord, aScore: number, bScore: number): void {
  if (aScore > bScore) {
    a.wins += 1
    b.losses += 1
  } else if (aScore < bScore) {
    a.losses += 1
    b.wins += 1
  } else {
    a.ties += 1
    b.ties += 1
  }
}

/**
 * The all-play H2H grid over whatever seasons/tiers the caller has scoped to. `weeks` is how many
 * distinct regular-season weeks were compared; zero means there are no results yet.
 */
export function allPlayGrid(seasons: SeasonData[]): AllPlayGrid {
  const teamSet = new Set<string>()
  for (const season of seasons) for (const team of season.teams) teamSet.add(team.memberId)
  const teams = [...teamSet].sort((a, b) => teamName(a).localeCompare(teamName(b)) || a.localeCompare(b))

  const records = new Map<string, Map<string, AllPlayRecord>>()
  for (const id of teams) {
    const row = new Map<string, AllPlayRecord>()
    for (const opponentId of teams) if (opponentId !== id) row.set(opponentId, blank())
    records.set(id, row)
  }

  const weekMaps = weeklyScoreMaps(seasons)
  for (const scores of weekMaps.values()) {
    const playing = teams.filter((id) => scores.has(id))
    for (let i = 0; i < playing.length; i++) {
      for (let j = i + 1; j < playing.length; j++) {
        const aId = playing[i]!
        const bId = playing[j]!
        tally(records.get(aId)!.get(bId)!, records.get(bId)!.get(aId)!, scores.get(aId)!, scores.get(bId)!)
      }
    }
  }

  const totals = new Map<string, AllPlayRecord>()
  for (const id of teams) totals.set(id, blank())
  for (const [id, row] of records) {
    const total = totals.get(id)!
    for (const record of row.values()) {
      total.wins += record.wins
      total.losses += record.losses
      total.ties += record.ties
    }
  }

  return { teams, records, totals, weeks: weekMaps.size }
}
