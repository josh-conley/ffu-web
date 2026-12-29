import type { Tier } from '@/config'
import { getPrizeSchedule, isCupRoundKey, type CrossLeagueSchedule, type CrossUnionSchedule, type CupPrizeSchedule, type CupRoundKey, type TierPrizeSchedule } from '@/config'
import type { SeasonData, Tournament } from '@/data'
import { regularSeasonComplete, regularSeasonTotals, winnerOf, type TeamTotals } from './games'
import { divisionWinnerIds } from './standings'
import { resolveCupFrom, type ResolvedRound } from './tournament'
import type { GameType, GameTypes } from './gameTypes'

// Career prize winnings — DERIVED, never stored. The published payout amounts live in config
// (config/prizes.ts); here we work out WHO won each category from the season's results and multiply
// through. Cross-union/cross-league prizes compare across every tier in a year, so this operates on
// the full season set (grouped by year), not one tier in isolation. FFU Cup prizes come from the
// year's tournament, resolved against those same seasons, so they land the week each round is played.
//
// Mid-season, only SETTLED money is paid: placements need a final placing, and the season-long
// categories (division titles, most points, highest floor, highest score in a loss, and the
// cross-union / cross-league versions) wait for the regular season to finish — until then their
// "winner" is just this week's leader. A weekly high score is settled the week it's scored, so it
// is paid as each week lands; that is what moves career winnings during the season.
//
// Tie handling: when teams tie for a category (same high score, same floor, …) every tied team is
// paid the full amount — mirroring how shared division pennants are credited. Rare; small effect.

/**
 * Total winnings for one member, split by league and by the game type that earned it, so the Stats
 * page can scope to both: placings are the postseason's, Cup purses the Cup's, every other prize
 * (division titles, weekly highs, the season-long and cross-union/league ones) the regular season's.
 */
export interface Winnings {
  total: number
  byTier: Partial<Record<Tier, number>>
  byTierType: Partial<Record<Tier, Partial<Record<GameType, number>>>>
}

/** What a member won in one league ('ALL' = every league) from the game types given. */
export function winningsIn(w: Winnings | undefined, league: Tier | 'ALL', types: GameTypes): number {
  if (w === undefined) return 0
  const tiers = league === 'ALL' ? Object.values(w.byTierType) : [w.byTierType[league]]
  return tiers.reduce((sum, byType) => sum + [...types].reduce((s, t) => s + (byType?.[t] ?? 0), 0), 0)
}

interface Award {
  memberIds: string[]
  value: number
}

interface TierMetrics {
  tier: Tier
  champion?: string
  runnerUp?: string
  third?: string
  divisionWinners: string[]
  mostPoints: Award
  highestFloor: Award
  highestScoreInLoss: Award
  weekly: Award[]
  pointsSum: number
  memberIds: string[]
  /** Regular season over — the season-long categories above are decided, not provisional. */
  settled: boolean
}

const NO_AWARD: Award = { memberIds: [], value: -Infinity }

/** Argmax over entries, keeping every tied member. Empty entries → no winners. */
function maxAward(entries: { memberId: string; value: number }[]): Award {
  let value = -Infinity
  const memberIds: string[] = []
  for (const e of entries) {
    if (e.value > value) {
      value = e.value
      memberIds.length = 0
      memberIds.push(e.memberId)
    } else if (e.value === value) {
      memberIds.push(e.memberId)
    }
  }
  return { memberIds, value }
}

/** Per regular-season week, the high scorer(s) across the tier. */
function weeklyHighs(season: SeasonData): Award[] {
  const byWeek = new Map<number, { memberId: string; value: number }[]>()
  for (const g of season.games) {
    if (g.isPlayoff) continue
    const arr = byWeek.get(g.week) ?? []
    for (const p of g.participants) arr.push({ memberId: p.memberId, value: p.score })
    byWeek.set(g.week, arr)
  }
  return [...byWeek.values()].map(maxAward)
}

/** Highest score by a team that still LOST, over the regular season. */
function scoreInLossAward(season: SeasonData): Award {
  const entries: { memberId: string; value: number }[] = []
  for (const g of season.games) {
    if (g.isPlayoff) continue
    const w = winnerOf(g)
    if (w === null) continue
    const loser = g.participants.find((p) => p.memberId !== w)
    if (loser) entries.push({ memberId: loser.memberId, value: loser.score })
  }
  return maxAward(entries)
}

function placement(season: SeasonData, rank: number): string | undefined {
  return season.teams.find((t) => t.finalPlacement === rank)?.memberId
}

/** The three season-long regular-season prizes a tier can offer, in the prize sheet's order. */
export const SEASON_LONG_PRIZES = ['mostPoints', 'highestFloor', 'highestScoreInLoss'] as const
export type SeasonLongPrize = (typeof SEASON_LONG_PRIZES)[number]

/** Who holds each season-long category on the games played so far — the leader, not yet the winner. */
function seasonLongAwards(season: SeasonData, totals: TeamTotals[]): Record<SeasonLongPrize, Award> {
  return {
    mostPoints: maxAward(totals.map((t) => ({ memberId: t.memberId, value: t.pointsFor }))),
    highestFloor: maxAward(totals.map((t) => ({ memberId: t.memberId, value: t.low }))),
    highestScoreInLoss: scoreInLossAward(season),
  }
}

function tierMetrics(season: SeasonData): TierMetrics {
  const totals = [...regularSeasonTotals(season).values()]
  const settled = regularSeasonComplete(season)
  const seasonLong = settled ? seasonLongAwards(season, totals) : undefined
  return {
    tier: season.tier,
    champion: placement(season, 1),
    runnerUp: placement(season, 2),
    third: placement(season, 3),
    divisionWinners: [...divisionWinnerIds(season)],
    mostPoints: seasonLong?.mostPoints ?? NO_AWARD,
    highestFloor: seasonLong?.highestFloor ?? NO_AWARD,
    highestScoreInLoss: seasonLong?.highestScoreInLoss ?? NO_AWARD,
    weekly: weeklyHighs(season),
    pointsSum: totals.reduce((sum, t) => sum + t.pointsFor, 0),
    memberIds: totals.map((t) => t.memberId),
    settled,
  }
}

/** One season-long prize in one league, as it stands: every team tied for the lead, and the number. */
export interface PrizeLeader {
  prize: SeasonLongPrize
  memberIds: string[]
  value: number
}

/**
 * Who leads each season-long prize the league's schedule actually offers, on the regular-season
 * games in `season` — pass a season rewound with seasonsThroughWeek to read it as of a past week.
 * `settled` says the regular season is over, so the leaders are the winners. Before it is, they
 * are only leaders: an early lead rarely holds, so callers must not present it as a result.
 * Categories nobody qualifies for yet (no loss has been recorded) are left out.
 */
export function prizeRaceLeaders(season: SeasonData): { settled: boolean; leaders: PrizeLeader[] } {
  const offered = getPrizeSchedule(season.year)?.tiers[season.tier] ?? {}
  const awards = seasonLongAwards(season, [...regularSeasonTotals(season).values()])
  const leaders = SEASON_LONG_PRIZES.filter((prize) => offered[prize] !== undefined)
    .map((prize) => ({ prize, ...awards[prize] }))
    .filter((leader) => leader.memberIds.length > 0)
  return { settled: regularSeasonComplete(season), leaders }
}

function add(result: Map<string, Winnings>, memberId: string, tier: Tier, type: GameType, amount: number): void {
  const w = result.get(memberId) ?? { total: 0, byTier: {}, byTierType: {} }
  w.total += amount
  w.byTier[tier] = (w.byTier[tier] ?? 0) + amount
  const byType = (w.byTierType[tier] ??= {})
  byType[type] = (byType[type] ?? 0) + amount
  result.set(memberId, w)
}

/** Award `amount` (if offered) to every member in `memberIds`, attributed to `tier` and `type`. */
function award(result: Map<string, Winnings>, memberIds: string[], tier: Tier, type: GameType, amount?: number): void {
  if (!amount) return
  for (const id of memberIds) add(result, id, tier, type, amount)
}

function applyTierPrizes(result: Map<string, Winnings>, m: TierMetrics, sched: TierPrizeSchedule): void {
  award(result, m.champion ? [m.champion] : [], m.tier, 'postseason', sched.champion)
  award(result, m.runnerUp ? [m.runnerUp] : [], m.tier, 'postseason', sched.runnerUp)
  award(result, m.third ? [m.third] : [], m.tier, 'postseason', sched.third)
  award(result, m.divisionWinners, m.tier, 'regular', sched.divisionChamp)
  award(result, m.mostPoints.memberIds, m.tier, 'regular', sched.mostPoints)
  award(result, m.highestFloor.memberIds, m.tier, 'regular', sched.highestFloor)
  award(result, m.highestScoreInLoss.memberIds, m.tier, 'regular', sched.highestScoreInLoss)
  if (sched.weeklyHighScore) for (const wk of m.weekly) award(result, wk.memberIds, m.tier, 'regular', sched.weeklyHighScore)
}

/** Union-wide winners of a single-value category: the members holding the global max across tiers. */
function crossWinners(awards: Award[]): string[] {
  const max = Math.max(...awards.map((a) => a.value))
  return awards.filter((a) => a.value === max).flatMap((a) => a.memberIds)
}

function tierOfMember(metrics: TierMetrics[]): Map<string, Tier> {
  const map = new Map<string, Tier>()
  for (const m of metrics) for (const id of m.memberIds) map.set(id, m.tier)
  return map
}

function applyCrossUnion(result: Map<string, Winnings>, metrics: TierMetrics[], sched: CrossUnionSchedule): void {
  const tierOf = tierOfMember(metrics)
  const pay = (ids: string[], amount?: number) => {
    if (!amount) return
    for (const id of ids) add(result, id, tierOf.get(id) as Tier, 'regular', amount)
  }
  // A union-wide best is only decided once EVERY league's season is: with one still running, its
  // provisional (empty) awards would hand the prize to a finished league by default.
  if (metrics.every((m) => m.settled)) {
    pay(crossWinners(metrics.map((m) => m.mostPoints)), sched.mostPoints)
    pay(crossWinners(metrics.map((m) => m.highestFloor)), sched.highestFloor)
    pay(crossWinners(metrics.map((m) => m.highestScoreInLoss)), sched.highestScoreInLoss)
  }
  if (sched.weeklyHighScore) {
    const weeks = Math.max(...metrics.map((m) => m.weekly.length))
    for (let i = 0; i < weeks; i++) {
      pay(crossWinners(metrics.map((m) => m.weekly[i]).filter((a): a is Award => a !== undefined)), sched.weeklyHighScore)
    }
  }
}

function applyCrossLeague(result: Map<string, Winnings>, metrics: TierMetrics[], sched: CrossLeagueSchedule): void {
  if (!sched.mostLeaguewidePoints || metrics.length === 0 || !metrics.every((m) => m.settled)) return
  const top = metrics.reduce((a, b) => (b.pointsSum > a.pointsSum ? b : a))
  award(result, top.memberIds, top.tier, 'regular', sched.mostLeaguewidePoints)
}

/**
 * The FFU Cup pays each team that wins a round AND advances out of it, keyed by that round. The
 * lowest-scoring winner a round sheds (`dropped`) won but did not advance, so is not paid; the
 * final's winner has nowhere to advance to and is paid the final's amount. A round nobody has
 * played yet has no winners, so a Cup pays out one round at a time as the weeks land.
 */
function applyCup(result: Map<string, Winnings>, tournament: Tournament, seasons: SeasonData[]): void {
  const amounts = getPrizeSchedule(tournament.year)?.cup
  if (!amounts) return
  for (const round of resolveCupFrom(tournament, seasons).rounds) {
    const amount = isCupRoundKey(round.key) ? amounts[round.key] : undefined
    if (amount) for (const side of advancedOutOf(round)) add(result, side.memberId, side.tier, 'cup', amount)
  }
}

/** The teams that won their game in `round` and were not then shed from its winners. */
function advancedOutOf(round: ResolvedRound): { memberId: string; tier: Tier }[] {
  const dropped = new Set(round.dropped.map((d) => d.ffuId))
  return round.matchups.flatMap((m) => {
    const side = m.winner === m.a.ffuId ? m.a : m.winner === m.b.ffuId ? m.b : undefined
    return side && !dropped.has(side.ffuId) ? [{ memberId: side.ffuId, tier: side.tier }] : []
  })
}

/**
 * Career winnings per member across all seasons (years without a published schedule are skipped).
 * `tournaments` is required, not defaulted: a caller that forgot it would quietly under-pay every
 * Cup winner, which is exactly the kind of wrong number nobody notices.
 */
export function careerWinnings(seasons: SeasonData[], tournaments: Tournament[]): Map<string, Winnings> {
  const result = new Map<string, Winnings>()
  const byYear = new Map<string, SeasonData[]>()
  for (const s of seasons) {
    const a = byYear.get(s.year) ?? []
    a.push(s)
    byYear.set(s.year, a)
  }
  for (const [year, yearSeasons] of byYear) {
    const sched = getPrizeSchedule(year)
    if (!sched) continue
    const metrics = yearSeasons.map(tierMetrics)
    for (const m of metrics) {
      const ts = sched.tiers[m.tier]
      if (ts) applyTierPrizes(result, m, ts)
    }
    if (sched.crossUnion) applyCrossUnion(result, metrics, sched.crossUnion)
    if (sched.crossLeague) applyCrossLeague(result, metrics, sched.crossLeague)
  }
  for (const tournament of tournaments) applyCup(result, tournament, seasons)
  return result
}

/**
 * What winning the Cup outright is worth: the Cup pays at every round you win and advance out of,
 * so the champion collects all of them. Undefined when any round's amount is still unannounced —
 * a partial total would understate the purse.
 */
export function cupWinnerPurse(cup: CupPrizeSchedule | undefined, roundKeys: readonly CupRoundKey[]): number | undefined {
  if (cup === undefined) return undefined
  let total = 0
  for (const key of roundKeys) {
    const amount = cup[key]
    if (amount === undefined) return undefined
    total += amount
  }
  return total
}
