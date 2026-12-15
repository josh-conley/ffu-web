import { LIVE_LEAGUE_IDS, playoffWeeks, regularSeasonWeeks, type Tier } from '@/config'
import type { Game, NflState, SeasonData, TeamWeekPoints } from '@/data'
import type { PlayoffWeek } from './playoffBracket'

// The live season once its regular season is over: which playoff weeks Sleeper has scores for, and
// the season file topped up with any regular-season week it doesn't have yet. The home page's
// playoff section reads these; the regular-season live block (useLiveWeek) bows out at week 15.

/** The live season (always Sleeper-era) plays its playoffs in these weeks. */
export const LIVE_PLAYOFF_WEEKS = playoffWeeks('sleeper')

export interface PlayoffScope {
  year: string
  leagueIds: Record<Tier, string>
  /** Playoff weeks already over. */
  done: number[]
  /** The playoff week being played, if one is. */
  current?: number
}

/**
 * The playoffs of a configured season, once Sleeper's clock is past its regular season; undefined
 * before then, and for a year with no league ids. After week 17 every playoff week is done.
 */
export function playoffScope(state: NflState | undefined, leagueIdsByYear: typeof LIVE_LEAGUE_IDS = LIVE_LEAGUE_IDS): PlayoffScope | undefined {
  const leagueIds = state ? leagueIdsByYear[state.year] : undefined
  if (!state || !leagueIds) return undefined
  const over = state.seasonType === 'post'
  if (!over && (state.seasonType !== 'regular' || state.week < LIVE_PLAYOFF_WEEKS[0]!)) return undefined
  const current = over ? undefined : LIVE_PLAYOFF_WEEKS.find((w) => w === state.week)
  return {
    year: state.year,
    leagueIds,
    done: LIVE_PLAYOFF_WEEKS.filter((w) => over || w < state.week),
    ...(current === undefined ? {} : { current }),
  }
}

/** Every team's points, grouped into playoff weeks; a week in `done` is final. */
export function toPlayoffWeeks(points: readonly TeamWeekPoints[], done: readonly number[]): PlayoffWeek[] {
  const byWeek = new Map<number, Map<string, number>>()
  for (const { week, memberId, points: p } of points) {
    const week_ = byWeek.get(week) ?? new Map<string, number>()
    week_.set(memberId, p)
    byWeek.set(week, week_)
  }
  return [...byWeek].sort(([a], [b]) => a - b).map(([week, map]) => ({ week, final: done.includes(week), points: map }))
}

/**
 * Regular-season weeks with no games in the season file. Normally none once the playoffs begin, but
 * Sleeper rolls over to week 15 early on Tuesday and the weekly refresh files week 14 at 9am ET:
 * seeds read in between would leave out the last week.
 */
export function unfiledRegularWeeks(season: SeasonData): number[] {
  const filed = new Set(season.games.filter((g) => !g.isPlayoff).map((g) => g.week))
  return regularSeasonWeeks(season.era).filter((w) => !filed.has(w))
}

/** `season` with Sleeper's games for the weeks it hasn't filed yet (unfiledRegularWeeks). */
export function withUnfiledGames(season: SeasonData, games: readonly Game[]): SeasonData {
  const missing = new Set(unfiledRegularWeeks(season))
  const extra = games.filter((g) => !g.isPlayoff && missing.has(g.week))
  return extra.length === 0 ? season : { ...season, games: [...season.games, ...extra] }
}
