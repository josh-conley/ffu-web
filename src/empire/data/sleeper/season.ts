import type { Division, SeasonData, SeasonStatus, SeasonTeam } from '@/empire/data/types'
import { bracketRounds, normalizeBracket } from './brackets'
import { normalizeGames } from './games'
import { resolveRosterManager, type ResolveManager } from './managers'
import type { RawBracketMatch, RawLeague, RawRoster, RawSeason } from './raw'

const STATUSES: readonly SeasonStatus[] = ['pre_draft', 'drafting', 'in_season', 'post_season', 'complete']

export function seasonStatus(league: RawLeague): SeasonStatus {
  const status = STATUSES.find((s) => s === league.status)
  if (!status) throw new Error(`league ${league.league_id}: unknown status "${league.status}"`)
  return status
}

/** Lineup slots that aren't starters. */
const NOT_STARTING = new Set(['BN', 'TAXI', 'IR'])

/** Sleeper splits points into whole and hundredths; rounded so float noise never shows. */
const points = (whole = 0, hundredths = 0) => Math.round((whole + hundredths / 100) * 100) / 100

function divisions(league: RawLeague): Division[] {
  const count = league.settings.divisions ?? 0
  return Array.from({ length: count }, (_, i) => ({ id: i + 1, name: league.metadata?.[`division_${i + 1}`] ?? `Division ${i + 1}` }))
}

/**
 * The playoff weeks and the weeks with final scores. Sleeper keeps `last_scored_leg` current in
 * season but it can stop short of the final in an archived league, so a complete season counts
 * every playoff week as final.
 */
export function seasonWeeks(league: RawLeague, rounds: number, nflWeek: number | null = null) {
  const start = league.settings.playoff_week_start
  const playoffWeeks = Array.from({ length: rounds }, (_, i) => start + i)
  const lastPlayoffWeek = playoffWeeks.at(-1) ?? start - 1
  const status = seasonStatus(league)
  const live = status === 'in_season' || status === 'post_season'
  const lastFinalWeek = status === 'complete' ? lastPlayoffWeek : Math.min(league.settings.last_scored_leg ?? 0, lastPlayoffWeek)
  // The league's week, or Sleeper's season-wide week when the league hasn't rolled over yet (it lags
  // by a day or so after each week's games end).
  const currentWeek = live ? Math.min(Math.max(league.settings.leg ?? 1, nflWeek ?? 0), lastPlayoffWeek) : null
  return { playoffWeeks, lastFinalWeek, currentWeek, lastWeek: currentWeek ?? lastFinalWeek }
}

function seasonTeam(roster: RawRoster, raw: RawSeason, resolve: ResolveManager): SeasonTeam {
  const manager = resolveRosterManager(roster, raw, resolve)
  const owner = raw.users.find((u) => u.user_id === roster.owner_id)
  const s = roster.settings
  return {
    rosterId: roster.roster_id,
    managerId: manager.managerId,
    managerSource: manager.source,
    ownerName: manager.ownerName,
    teamName: owner?.metadata?.team_name?.trim() || null,
    division: s.division ?? null,
    record: { wins: s.wins ?? 0, losses: s.losses ?? 0, ties: s.ties ?? 0 },
    pointsFor: points(s.fpts, s.fpts_decimal),
    pointsAgainst: points(s.fpts_against, s.fpts_against_decimal),
  }
}

/**
 * How many playoff rounds there are: the bracket's, once Sleeper has drawn it. Before that (the
 * regular season), the rounds a bracket of that many teams needs: 6 teams, 3 rounds (two byes).
 */
export function playoffRounds(league: RawLeague, winners: readonly RawBracketMatch[]): number {
  return bracketRounds(winners) || Math.ceil(Math.log2(league.settings.playoff_teams ?? 1))
}

/** One season of Sleeper reads as the domain's SeasonData. */
export function normalizeSeason(raw: RawSeason, resolve: ResolveManager): SeasonData {
  const { league } = raw
  const weeks = seasonWeeks(league, playoffRounds(league, raw.winners), raw.nflWeek)
  const brackets = { winners: normalizeBracket(raw.winners), consolation: normalizeBracket(raw.losers) }
  return {
    schemaVersion: 1,
    year: league.season,
    status: seasonStatus(league),
    regularSeasonWeeks: league.settings.playoff_week_start - 1,
    playoffWeeks: weeks.playoffWeeks,
    lastFinalWeek: weeks.lastFinalWeek,
    currentWeek: weeks.currentWeek,
    medianGame: league.settings.league_average_match === 1,
    divisions: divisions(league),
    starterSlots: league.roster_positions.filter((p) => !NOT_STARTING.has(p)),
    teams: raw.rosters.map((r) => seasonTeam(r, raw, resolve)).sort((a, b) => a.rosterId - b.rosterId),
    games: normalizeGames(raw.matchups, brackets, league.settings.playoff_week_start, weeks.lastWeek),
    brackets,
    tradedPicks: raw.tradedPicks
      .map((p) => ({ season: p.season, round: p.round, originalRosterId: p.roster_id, ownerRosterId: p.owner_id }))
      .sort((a, b) => a.season.localeCompare(b.season) || a.round - b.round || a.originalRosterId - b.originalRosterId),
  }
}
