import { regularSeasonWeeks } from '@/config'
import type { Game, ScheduledGame, SeasonData } from '@/data'

// Per-game derivations + regular-season aggregation. This is the base "derive winners/records/
// margins from symmetric participants" layer — winner is NEVER stored, always computed here.

/**
 * Has this season been played at all?
 *
 * A season's file exists from the day its leagues are created on Sleeper — teams, divisions and
 * league metadata are known months before week 1 — so a file alone proves nothing. Games are the
 * usual evidence, but a stored W-L-T counts too: the ESPN-era migration and several fixtures carry
 * team records without per-game rows, and those seasons were certainly played. A season is unplayed
 * only when there is neither.
 */
export function hasBeenPlayed(season: SeasonData): boolean {
  if (season.games.length > 0) return true
  return season.teams.some((t) => t.record.wins + t.record.losses + t.record.ties > 0)
}

/**
 * Is the regular season over? Anything awarded on the WHOLE regular season — a division title, most
 * points, highest floor — is only decided then; before it, the "winner" is just whoever leads this
 * week and may not by the next.
 *
 * Over once every regular-season week has results. A final placing or a playoff game proves it too,
 * which is what settles the ESPN-era files that carry records without per-game rows.
 */
export function regularSeasonComplete(season: SeasonData): boolean {
  if (season.teams.some((t) => t.finalPlacement !== undefined)) return true
  if (season.games.some((g) => g.isPlayoff)) return true
  const played = new Set(season.games.map((g) => g.week))
  return regularSeasonWeeks(season.era).every((week) => played.has(week))
}

export function isTie(game: Game): boolean {
  const [a, b] = game.participants
  return a !== undefined && b !== undefined && a.score === b.score
}

/** Winning memberId, or null for a tie. */
export function winnerOf(game: Game): string | null {
  const [a, b] = game.participants
  if (a === undefined || b === undefined || a.score === b.score) return null
  return a.score > b.score ? a.memberId : b.memberId
}

/** Absolute scoring margin. */
export function marginOf(game: Game): number {
  const [a, b] = game.participants
  if (a === undefined || b === undefined) return 0
  return Math.abs(a.score - b.score)
}

export function scoreFor(game: Game, memberId: string): number | undefined {
  return game.participants.find((p) => p.memberId === memberId)?.score
}

export interface TeamTotals {
  memberId: string
  wins: number
  losses: number
  ties: number
  pointsFor: number
  pointsAgainst: number
  scores: number[]
  high: number
  low: number
  average: number
  winPct: number
}

/** Exported for callers that need a placeholder row for a member with zero games so far this season
 *  (e.g. live standings on week 1 — see selectors/liveWeek.ts). */
export function emptyTotals(memberId: string): TeamTotals {
  return {
    memberId,
    wins: 0,
    losses: 0,
    ties: 0,
    pointsFor: 0,
    pointsAgainst: 0,
    scores: [],
    high: 0,
    low: 0,
    average: 0,
    winPct: 0,
  }
}

function applyGame(totals: TeamTotals, own: number, opp: number): void {
  totals.scores.push(own)
  totals.pointsFor += own
  totals.pointsAgainst += opp
  if (own > opp) totals.wins += 1
  else if (own < opp) totals.losses += 1
  else totals.ties += 1
}

function finalize(totals: TeamTotals): void {
  if (totals.scores.length > 0) {
    totals.high = Math.max(...totals.scores)
    totals.low = Math.min(...totals.scores)
    totals.average = totals.scores.reduce((sum, s) => sum + s, 0) / totals.scores.length
  }
  const games = totals.wins + totals.losses + totals.ties
  totals.winPct = games > 0 ? (totals.wins + totals.ties * 0.5) / games : 0
}

/** Per-member totals over the regular season (excludes playoff games). Only reads `.games`, so a
 *  live in-progress season's partial data satisfies this too (see selectors/liveWeek.ts). */
export function regularSeasonTotals(season: Pick<SeasonData, 'games'>): Map<string, TeamTotals> {
  const totals = new Map<string, TeamTotals>()
  const ensure = (id: string): TeamTotals => {
    let t = totals.get(id)
    if (t === undefined) {
      t = emptyTotals(id)
      totals.set(id, t)
    }
    return t
  }

  for (const game of season.games) {
    if (game.isPlayoff) continue
    const [a, b] = game.participants
    if (a === undefined || b === undefined) continue
    applyGame(ensure(a.memberId), a.score, b.score)
    applyGame(ensure(b.memberId), b.score, a.score)
  }

  for (const t of totals.values()) finalize(t)
  return totals
}

/** Distinct regular-season weeks with results recorded — a season's progress, in weeks. */
export function regularSeasonWeeksPlayed(season: Pick<SeasonData, 'games'>): number {
  return new Set(season.games.filter((g) => !g.isPlayoff).map((g) => g.week)).size
}

export interface WeekRecord {
  wins: number
  losses: number
  ties: number
}

/**
 * Each member's cumulative REGULAR-SEASON record THROUGH each week (inclusive of that week's result),
 * keyed memberId → week → record. Playoff games are excluded — their standing is the seed, not a
 * W-L. Reads only `.games`, so a partial/live season works too.
 */
export function runningRecords(season: Pick<SeasonData, 'games'>): Map<string, Map<number, WeekRecord>> {
  const byWeek = new Map<number, Game[]>()
  for (const g of season.games) {
    if (g.isPlayoff) continue
    const arr = byWeek.get(g.week) ?? []
    arr.push(g)
    byWeek.set(g.week, arr)
  }
  const result = new Map<string, Map<number, WeekRecord>>()
  const running = new Map<string, WeekRecord>()
  const ensure = (id: string): WeekRecord => {
    let r = running.get(id)
    if (r === undefined) {
      r = { wins: 0, losses: 0, ties: 0 }
      running.set(id, r)
    }
    return r
  }
  for (const week of [...byWeek.keys()].sort((a, b) => a - b)) {
    for (const g of byWeek.get(week)!) {
      const winner = winnerOf(g)
      for (const p of g.participants) {
        const r = ensure(p.memberId)
        if (winner === null) r.ties += 1
        else if (p.memberId === winner) r.wins += 1
        else r.losses += 1
      }
    }
    for (const [id, r] of running) {
      const perWeek = result.get(id) ?? new Map<number, WeekRecord>()
      perWeek.set(week, { ...r })
      result.set(id, perWeek)
    }
  }
  return result
}

/** Per-member high/low single-game score of a season's regular season (the default, see gameTypes). */
export function seasonHighLow(season: SeasonData): Map<string, { high: number; low: number }> {
  const out = new Map<string, { high: number; low: number }>()
  for (const game of season.games) {
    if (game.isPlayoff) continue
    for (const p of game.participants) {
      const cur = out.get(p.memberId)
      if (cur === undefined) out.set(p.memberId, { high: p.score, low: p.score })
      else {
        cur.high = Math.max(cur.high, p.score)
        cur.low = Math.min(cur.low, p.score)
      }
    }
  }
  return out
}

export interface WeekGames {
  week: number
  games: Game[]
}

/** Games grouped by week, ascending (for week-by-week views like Matchups). */
export interface WeekFixtures {
  week: number
  fixtures: ScheduledGame[]
}

/**
 * Weeks still to be played: everything in the published schedule whose week has no games yet.
 *
 * Derived by subtracting played weeks rather than trusting the schedule to shrink, so a fixture
 * list that covers the whole season (which Sleeper's does) never double-reports a week that has
 * already been played. Empty for every backfilled season, which publishes no schedule.
 */
export function upcomingFixtures(season: SeasonData): WeekFixtures[] {
  if (season.schedule === undefined || season.schedule.length === 0) return []
  const played = new Set(season.games.map((g) => g.week))
  const byWeek = new Map<number, ScheduledGame[]>()
  for (const fixture of season.schedule) {
    if (played.has(fixture.week)) continue
    byWeek.set(fixture.week, [...(byWeek.get(fixture.week) ?? []), fixture])
  }
  return [...byWeek.entries()].sort((a, b) => a[0] - b[0]).map(([week, fixtures]) => ({ week, fixtures }))
}

export function gamesByWeek(season: SeasonData): WeekGames[] {
  const byWeek = new Map<number, Game[]>()
  for (const game of season.games) {
    const games = byWeek.get(game.week)
    if (games === undefined) byWeek.set(game.week, [game])
    else games.push(game)
  }
  return [...byWeek.entries()].sort((a, b) => a[0] - b[0]).map(([week, games]) => ({ week, games }))
}
