import type { Game, SeasonData, TeamRecord } from '@/empire/data/types'

/** A team's regular season, derived from its games: the two halves of the record, and points. */
export interface TeamResults {
  h2h: TeamRecord
  /** Against the league median each week (all zeros when the league plays no median game). */
  median: TeamRecord
  pointsFor: number
  pointsAgainst: number
  games: number
}

const emptyRecord = (): TeamRecord => ({ wins: 0, losses: 0, ties: 0 })

function tally(record: TeamRecord, mine: number, theirs: number): void {
  if (mine > theirs) record.wins++
  else if (mine < theirs) record.losses++
  else record.ties++
}

/** The regular-season games whose scores are final. */
export function finalRegularGames(season: SeasonData): Game[] {
  return season.games.filter((g) => g.kind === 'regular' && g.week <= season.lastFinalWeek)
}

/** The middle score of a week: the mean of the middle two when the count is even. */
export function median(scores: readonly number[]): number {
  if (scores.length === 0) return 0
  const sorted = [...scores].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2
}

/** Each final regular-season week's median score. */
export function weeklyMedians(season: SeasonData): Map<number, number> {
  const byWeek = new Map<number, number[]>()
  for (const g of finalRegularGames(season)) byWeek.set(g.week, [...(byWeek.get(g.week) ?? []), ...g.sides.map((s) => s.points)])
  return new Map([...byWeek].map(([week, scores]) => [week, median(scores)]))
}

/**
 * Every team's regular season, from the games. With the median game on, a week is two results:
 * the head-to-head game, and a win (loss) for scoring above (below) the week's median. Together
 * they reproduce Sleeper's own W-L exactly; the sync checks that for every season.
 */
export function teamResults(season: SeasonData): Map<number, TeamResults> {
  const out = new Map(season.teams.map((t) => [t.rosterId, { h2h: emptyRecord(), median: emptyRecord(), pointsFor: 0, pointsAgainst: 0, games: 0 }]))
  const medians = weeklyMedians(season)
  for (const game of finalRegularGames(season)) {
    const [a, b] = game.sides
    for (const [me, them] of [[a, b], [b, a]] as const) {
      const r = out.get(me.rosterId)
      if (!r) continue
      tally(r.h2h, me.points, them.points)
      if (season.medianGame) tally(r.median, me.points, medians.get(game.week) ?? 0)
      r.pointsFor += me.points
      r.pointsAgainst += them.points
      r.games++
    }
  }
  return out
}

export const addRecords = (a: TeamRecord, b: TeamRecord): TeamRecord => ({ wins: a.wins + b.wins, losses: a.losses + b.losses, ties: a.ties + b.ties })

/** Win share with ties as half: 0..1, or 0 before any result. */
export function winPct(r: TeamRecord): number {
  const n = r.wins + r.losses + r.ties
  return n === 0 ? 0 : (r.wins + r.ties / 2) / n
}

export type MedianResult = 'win' | 'loss' | 'tie'

/**
 * Each team's result against the median in a final regular-season week (the median game), or an
 * empty map when the week has none: a playoff week, a week still being played, or a league without it.
 */
export function medianResults(season: SeasonData, week: number): Map<number, MedianResult> {
  const out = new Map<number, MedianResult>()
  const median = season.medianGame ? weeklyMedians(season).get(week) : undefined
  if (median === undefined) return out
  for (const g of finalRegularGames(season).filter((game) => game.week === week)) {
    for (const s of g.sides) out.set(s.rosterId, s.points > median ? 'win' : s.points < median ? 'loss' : 'tie')
  }
  return out
}
