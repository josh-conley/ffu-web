import type { Game, SeasonData } from '@/data'
import type { WeekRecord } from './games'
import { regularSeasonTotals } from './games'

// "What if every week also had a game against the league median?" — a hypothetical format some
// leagues play: each team gets its real head-to-head result PLUS a win if it outscored the league's
// median that week (a loss if under, a tie if exactly on it). Derived from the games, never stored.
// Regular season only, like the standings it is set against.

export interface MedianRecordRow {
  memberId: string
  /** The real head-to-head record, from the games. */
  actual: WeekRecord
  /** The extra game alone: one result per week against that week's league median. */
  vsMedian: WeekRecord
  /** actual + vsMedian: the record the team would carry in a median league. */
  combined: WeekRecord
  pointsFor: number
  /** Standings place with the median game (winPct → pointsFor), 1-based, ties shared. */
  rank: number
  /** Standings place on the actual record alone, same ordering — for the movement column. */
  actualRank: number
}

/** The median of a non-empty list (mean of the middle two for an even count). */
export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2
}

/** Each week's regular-season scores, keyed week → memberId → score. */
function weeklyScores(games: Game[]): Map<number, Map<string, number>> {
  const byWeek = new Map<number, Map<string, number>>()
  for (const game of games) {
    if (game.isPlayoff) continue
    const week = byWeek.get(game.week) ?? new Map<string, number>()
    for (const p of game.participants) week.set(p.memberId, p.score)
    byWeek.set(game.week, week)
  }
  return byWeek
}

/** Each member's record against the weekly league median. */
export function medianGameRecords(season: Pick<SeasonData, 'games'>): Map<string, WeekRecord> {
  const out = new Map<string, WeekRecord>()
  for (const scores of weeklyScores(season.games).values()) {
    const line = median([...scores.values()])
    for (const [memberId, score] of scores) {
      const r = out.get(memberId) ?? { wins: 0, losses: 0, ties: 0 }
      if (score > line) r.wins += 1
      else if (score < line) r.losses += 1
      else r.ties += 1
      out.set(memberId, r)
    }
  }
  return out
}

function pct(r: WeekRecord): number {
  const games = r.wins + r.losses + r.ties
  return games > 0 ? (r.wins + r.ties * 0.5) / games : 0
}

/** 1-based standings places by winPct then points for; exact ties share a place. */
function placeBy<T>(items: T[], record: (t: T) => WeekRecord, points: (t: T) => number): Map<T, number> {
  const sorted = [...items].sort((a, b) => pct(record(b)) - pct(record(a)) || points(b) - points(a))
  const places = new Map<T, number>()
  sorted.forEach((item, i) => {
    const prev = sorted[i - 1]
    const tied = prev !== undefined && pct(record(prev)) === pct(record(item)) && points(prev) === points(item)
    places.set(item, tied ? places.get(prev)! : i + 1)
  })
  return places
}

/** Every team's actual, vs-median and combined regular-season records, ordered by the combined. */
export function medianRecords(season: Pick<SeasonData, 'games'>): MedianRecordRow[] {
  const totals = regularSeasonTotals(season)
  const vsMedian = medianGameRecords(season)
  const rows = [...totals.values()].map((t) => {
    const actual = { wins: t.wins, losses: t.losses, ties: t.ties }
    const extra = vsMedian.get(t.memberId) ?? { wins: 0, losses: 0, ties: 0 }
    const combined = { wins: actual.wins + extra.wins, losses: actual.losses + extra.losses, ties: actual.ties + extra.ties }
    return { memberId: t.memberId, actual, vsMedian: extra, combined, pointsFor: t.pointsFor, rank: 0, actualRank: 0 }
  })
  const combinedPlace = placeBy(rows, (r) => r.combined, (r) => r.pointsFor)
  const actualPlace = placeBy(rows, (r) => r.actual, (r) => r.pointsFor)
  for (const r of rows) {
    r.rank = combinedPlace.get(r)!
    r.actualRank = actualPlace.get(r)!
  }
  return rows.sort((a, b) => a.rank - b.rank)
}
