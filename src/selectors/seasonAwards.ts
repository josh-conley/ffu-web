import { canBePromoted, canBeRelegated, tierRank, type Tier } from '@/config'
import type { PlayerMap, SeasonData, SeasonLineups, Tournament } from '@/data'
import { cupRuns } from './cupHistory'
import { REGULAR_SEASON } from './gameTypes'
import { seasonEfficiency } from './lineupEfficiency'
import { MILESTONE_CATEGORIES, milestoneStandings, type MilestoneCategory } from './milestones'
import { buildRecordBook, type MatchupRecord, type TeamGameRecord } from './records'
import { finalStandings, type StandingRow } from './standings'
import { seasonUpr } from './upr'

// "The Year in FFU" — one completed season's awards and final standings, derived from the same
// season files / lineups / Cup bracket the rest of the site reads. Nothing is stored and no award
// is hand-picked: every winner is an argmax or a single value from an existing selector.
//
// Scope: game awards (single-game scores, blowout, closest) count the REGULAR SEASON, matching the
// Records page's default and the game-type rules. Lineup efficiency covers every week the lineup
// files hold (lineup data exists from the Sleeper era; 2021 is Premier only, all leagues from 2022).

/** The movement a final placing earns: three up, three down (where the tier has a neighbour). */
export type FinalMove = 'promoted' | 'relegated'

export interface FinalStandingRow extends StandingRow {
  move: FinalMove | undefined
}

export interface LeagueFinal {
  tier: Tier
  standings: FinalStandingRow[]
  champion: FinalStandingRow | undefined
  runnerUp: FinalStandingRow | undefined
}

export interface UprLeader {
  memberId: string
  tier: Tier
  upr: number
}

export interface TopScorer {
  memberId: string
  tier: Tier
  pointsFor: number
}

export interface CupWinner {
  memberId: string
  tier: Tier
}

export interface LineupAward {
  memberId: string
  tier: Tier
  efficiency: number
  lost: number
  /** Average points left on the bench per week played. */
  lostPerGame: number
  weeks: number
}

export interface MilestoneInYear {
  memberId: string
  category: MilestoneCategory
  milestone: number
}

export interface SeasonAwardsResult {
  year: string
  leagues: LeagueFinal[]
  cupChampion: CupWinner | undefined
  uprLeader: UprLeader | undefined
  topScorer: TopScorer | undefined
  highestGame: TeamGameRecord | undefined
  lowestGame: TeamGameRecord | undefined
  biggestBlowout: MatchupRecord | undefined
  closestGame: MatchupRecord | undefined
  bestLineup: LineupAward | undefined
  worstLineup: LineupAward | undefined
  milestones: MilestoneInYear[]
}

export interface SeasonAwardsInput {
  seasons: readonly SeasonData[]
  tournaments?: readonly Tournament[]
  lineups?: readonly SeasonLineups[]
  players?: PlayerMap
  year: string
}

/**
 * Promotion/relegation is the playoff bracket's rule, not the legacy stored flags in the season
 * files (those only carry two of each): the top three (Championship pair + 3rd Place winner) go up
 * and the bottom three (Last Place pair + 9th Place loser) go down — final places 1–3 and 10–12.
 * Only where the tier has a league above/below to move to (DECISIONS 2026-12-22).
 */
function moveFor(tier: Tier, rank: number, size: number): FinalMove | undefined {
  if (canBePromoted(tier) && rank <= 3) return 'promoted'
  if (canBeRelegated(tier) && rank > size - 3) return 'relegated'
  return undefined
}

/** Final standings per league, in prestige order, with the top two rows pulled out. */
function leagueFinals(yearSeasons: readonly SeasonData[]): LeagueFinal[] {
  return [...yearSeasons]
    .sort((a, b) => tierRank(a.tier) - tierRank(b.tier))
    .map((season) => {
      const complete = season.teams.every((team) => team.finalPlacement !== undefined)
      const standings: FinalStandingRow[] = finalStandings(season).map((row) => ({
        ...row,
        move: complete ? moveFor(season.tier, row.rank, season.teams.length) : undefined,
      }))
      return {
        tier: season.tier,
        standings,
        champion: standings.find((row) => row.rank === 1),
        runnerUp: standings.find((row) => row.rank === 2),
      }
    })
}

/** Highest UPR in the year across all leagues; UPR is the one rating that compares across them. */
function uprLeader(yearSeasons: readonly SeasonData[]): UprLeader | undefined {
  const rows: UprLeader[] = []
  for (const season of yearSeasons) {
    for (const [memberId, upr] of seasonUpr(season)) rows.push({ memberId, tier: season.tier, upr })
  }
  rows.sort((a, b) => b.upr - a.upr || a.memberId.localeCompare(b.memberId))
  return rows[0]
}

/** Most stored regular-season points across the whole Union. */
function topScorer(yearSeasons: readonly SeasonData[]): TopScorer | undefined {
  const rows: TopScorer[] = yearSeasons.flatMap((season) =>
    season.teams.map((team) => ({ memberId: team.memberId, tier: season.tier, pointsFor: team.points.for })),
  )
  rows.sort((a, b) => b.pointsFor - a.pointsFor || a.memberId.localeCompare(b.memberId))
  return rows[0]
}

/** The FFU Cup champion for the year, when a Cup was drawn and finished. */
function cupChampion(yearSeasons: readonly SeasonData[], tournaments: readonly Tournament[], year: string): CupWinner | undefined {
  const run = cupRuns(yearSeasons, tournaments).find((r) => r.year === year && r.champion)
  return run === undefined ? undefined : { memberId: run.memberId, tier: run.tier }
}

const byBestLineup = (a: LineupAward, b: LineupAward) =>
  b.efficiency - a.efficiency || a.lostPerGame - b.lostPerGame || a.memberId.localeCompare(b.memberId)
const byWorstLineup = (a: LineupAward, b: LineupAward) =>
  a.efficiency - b.efficiency || b.lostPerGame - a.lostPerGame || a.memberId.localeCompare(b.memberId)

/** Best and worst lineup efficiency for the year (empty when there are no lineup files / players). */
function lineupAwards(yearLineups: readonly SeasonLineups[], players: PlayerMap | undefined): { best?: LineupAward; worst?: LineupAward } {
  if (players === undefined) return {}
  const rows: LineupAward[] = []
  for (const lineups of yearLineups) {
    for (const entry of seasonEfficiency(lineups, players).values()) {
      if (entry.weeks.length === 0) continue
      rows.push({
        memberId: entry.memberId,
        tier: lineups.tier,
        efficiency: entry.efficiency,
        lost: entry.lost,
        lostPerGame: entry.lost / entry.weeks.length,
        weeks: entry.weeks.length,
      })
    }
  }
  if (rows.length === 0) return {}
  return { best: [...rows].sort(byBestLineup)[0], worst: [...rows].sort(byWorstLineup)[0] }
}

const CATEGORY_ORDER = new Map(MILESTONE_CATEGORIES.map((category, i) => [category, i]))

/** Every career milestone passed during `year`, category order, then biggest threshold first. */
function milestonesReachedIn(seasons: readonly SeasonData[], tournaments: readonly Tournament[], year: string): MilestoneInYear[] {
  const rows: MilestoneInYear[] = []
  for (const standing of milestoneStandings([...seasons], [...tournaments])) {
    for (const achieved of standing.achieved) {
      if (achieved.year === year) rows.push({ memberId: standing.memberId, category: standing.category, milestone: achieved.milestone })
    }
  }
  rows.sort(
    (a, b) =>
      (CATEGORY_ORDER.get(a.category) ?? 0) - (CATEGORY_ORDER.get(b.category) ?? 0) ||
      b.milestone - a.milestone ||
      a.memberId.localeCompare(b.memberId),
  )
  return rows
}

/**
 * One season's awards and final standings. `seasons`, `tournaments` and `lineups` may be the full
 * history: the selector filters to `year` (and earlier, for career milestones) so a yearbook view
 * can never be affected by a season that hasn't happened yet. Undefined when `year` has no seasons.
 */
export function seasonAwards({ seasons, tournaments = [], lineups = [], players, year }: SeasonAwardsInput): SeasonAwardsResult | undefined {
  const upToSeasons = seasons.filter((s) => Number(s.year) <= Number(year))
  const yearSeasons = upToSeasons.filter((s) => s.year === year)
  if (yearSeasons.length === 0) return undefined

  const upToTournaments = tournaments.filter((t) => Number(t.year) <= Number(year))
  const book = buildRecordBook(yearSeasons, { types: REGULAR_SEASON })
  const lineup = lineupAwards(
    lineups.filter((l) => l.year === year),
    players,
  )

  return {
    year,
    leagues: leagueFinals(yearSeasons),
    cupChampion: cupChampion(yearSeasons, upToTournaments, year),
    uprLeader: uprLeader(yearSeasons),
    topScorer: topScorer(yearSeasons),
    highestGame: book.highestGames[0],
    lowestGame: book.lowestGames[0],
    biggestBlowout: book.biggestBlowouts[0],
    closestGame: book.closestGames[0],
    bestLineup: lineup.best,
    worstLineup: lineup.worst,
    milestones: milestonesReachedIn(upToSeasons, upToTournaments, year),
  }
}
