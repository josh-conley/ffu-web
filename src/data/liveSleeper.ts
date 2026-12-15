import type { Tier } from '@/config/types'
import { memberBySleeperId } from '@/config'
import type { Game, GameParticipant, LineupPlayer, LiveSeasonData, PlayerMap, PlayerProjection, TeamLineup, TeamWeekPoints } from './types'
import { assertGame } from './validate'
import { fetchWeekProjections } from './liveNfl'
import { sleeperGet } from './sleeperApi'

// Live client-side reads of Sleeper's public API for the season currently in progress. Deliberately
// NOT part of `LeagueDataProvider`/`getSeason` (see LiveSeasonData in types.ts): that contract and
// its validator assume a mostly-complete season, which every other page/selector already relies on,
// so retrofitting it for a partial in-progress season would be a much larger, riskier change than
// these live views need. This module is additive: the home page's This Week section, the live box
// score, and the Matchups page's in-progress week read it; nothing that reads a season file does.

export interface NflState {
  week: number
  seasonType: 'pre' | 'regular' | 'post'
  year: string
  /** `YYYY-MM-DD` of week 1, per Sleeper — see seasonHasStarted(). Empty if they ever stop sending it. */
  seasonStartDate: string
}

/** The current NFL week per Sleeper — flips over Tuesday morning after Monday Night Football. */
export async function fetchNflState(): Promise<NflState> {
  const raw = await sleeperGet<{ week: number; season_type: string; season: string; season_start_date?: string }>('/state/nfl')
  const seasonType: NflState['seasonType'] = raw.season_type === 'regular' || raw.season_type === 'post' ? raw.season_type : 'pre'
  return { week: raw.week, seasonType, year: raw.season, seasonStartDate: raw.season_start_date ?? '' }
}

interface SleeperRoster {
  roster_id: number
  owner_id: string
  /** Player ids on injured reserve right now. */
  reserve?: string[] | null
}

// How stale each league read may be when it's shared through sleeperApi's in-memory cache. Which
// Sleeper account owns which roster, and the league's slots and scoring, don't change inside a
// visit (a mid-season takeover shows up on the next page load), so the polled scores never re-ask
// for them. IR does move, but only matters to the box score's bench split: minutes-old is fine.
const FOR_THE_VISIT = { maxAgeMs: Infinity }
const IR_MAX_AGE = { maxAgeMs: 10 * 60_000 }

async function fetchRosters(leagueId: string, options: { maxAgeMs: number }): Promise<SleeperRoster[]> {
  const rosters = await sleeperGet<SleeperRoster[]>(`/league/${leagueId}/rosters`, options)
  if (!Array.isArray(rosters)) throw new Error(`Sleeper league/${leagueId}/rosters: not an array`)
  return rosters
}

async function fetchRosterMap(leagueId: string): Promise<Map<number, string>> {
  return rosterMapOf(await fetchRosters(leagueId, FOR_THE_VISIT))
}

/** roster_id -> ffuId, via the same config used by scripts/backfill-lineups.mjs (memberBySleeperId).
 *  A roster whose owner isn't in `members.ts` yet is dropped (warned, not thrown) — expected on day
 *  one of a new season before every new member has been added to config. */
function rosterMapOf(rosters: SleeperRoster[]): Map<number, string> {
  const map = new Map<number, string>()
  for (const r of rosters) {
    const member = memberBySleeperId(String(r.owner_id))
    if (!member) {
      console.warn(`[liveSleeper] roster ${r.roster_id} (owner ${r.owner_id}) has no matching Member yet — its games are dropped`)
      continue
    }
    map.set(r.roster_id, member.ffuId)
  }
  return map
}

interface SleeperMatchupEntry {
  roster_id: number
  matchup_id: number | null
  points: number
}

/** One pairing -> a Game, or null when it can't be resolved (bye, unmapped roster, uneven group). */
function buildGame(week: number, entries: SleeperMatchupEntry[], rosterMap: Map<number, string>): Game | null {
  if (entries.length !== 2) return null
  const [e0, e1] = entries
  if (e0 === undefined || e1 === undefined) return null
  const m0 = rosterMap.get(e0.roster_id)
  const m1 = rosterMap.get(e1.roster_id)
  if (m0 === undefined || m1 === undefined) return null
  const participants: [GameParticipant, GameParticipant] = [
    { memberId: m0, score: e0.points },
    { memberId: m1, score: e1.points },
  ]
  const game: Game = { week, isPlayoff: false, participants }
  assertGame(game, `live wk${week}`)
  return game
}

/** A polled read of a week in progress wants Sleeper's current scores, not its CDN's (see fetchLiveWeeksGames). */
interface ReadOptions {
  fresh?: boolean
}

async function fetchWeekGames(leagueId: string, week: number, rosterMap: Map<number, string>, { fresh }: ReadOptions = {}): Promise<Game[]> {
  const entries = await sleeperGet<SleeperMatchupEntry[]>(`/league/${leagueId}/matchups/${week}`, { fresh })
  if (!Array.isArray(entries)) throw new Error(`Sleeper league/${leagueId}/matchups/${week}: not an array`)
  const byMatchup = new Map<number, SleeperMatchupEntry[]>()
  for (const e of entries) {
    if (e.matchup_id === null) continue // bye
    const group = byMatchup.get(e.matchup_id) ?? []
    group.push(e)
    byMatchup.set(e.matchup_id, group)
  }
  const games: Game[] = []
  for (const group of byMatchup.values()) {
    const game = buildGame(week, group, rosterMap)
    if (game) games.push(game)
  }
  return games
}

/**
 * The live season through `currentWeek` (inclusive — that week's scores may be partial/in progress).
 * `currentWeek` is supplied by the caller (from `fetchNflState`, or a fixed week when exercising this
 * against a real completed season for testing) rather than fetched again here.
 */
export async function fetchLiveSeason(tier: Tier, year: string, leagueId: string, currentWeek: number): Promise<LiveSeasonData> {
  const rosterMap = await fetchRosterMap(leagueId)
  const weeks = Array.from({ length: currentWeek }, (_, i) => i + 1)
  const gamesByWeek = await Promise.all(weeks.map((week) => fetchWeekGames(leagueId, week, rosterMap)))
  return {
    tier,
    year,
    leagueId,
    currentWeek,
    memberIds: [...new Set(rosterMap.values())],
    games: gamesByWeek.flat(),
  }
}

/**
 * The games of `weeks` as Sleeper has them right now — partial scores while a week is being played.
 * For a page built on the season file, whose weeks are only written once complete (Matchups), to
 * fill in the weeks it doesn't have yet; and for the home page's poll of the week in progress, which
 * costs one request per league because the roster map is kept for the visit. That poll passes
 * `fresh`: during a game Sleeper's CDN can hand back scores minutes old (see sleeperApi).
 */
export async function fetchLiveWeeksGames(leagueId: string, weeks: readonly number[], options: ReadOptions = {}): Promise<Game[]> {
  const rosterMap = await fetchRosterMap(leagueId)
  const games = await Promise.all(weeks.map((week) => fetchWeekGames(leagueId, week, rosterMap, options)))
  return games.flat()
}

/**
 * Every team's points in each of `weeks`, paired or not: what the playoff brackets are scored from,
 * since they pair teams by the bylaws' seeds rather than by Sleeper's bracket. A team on a bye still
 * has its week's points; they just don't count for anything. `fresh` as for fetchLiveWeeksGames.
 */
export async function fetchLiveTeamPoints(leagueId: string, weeks: readonly number[], { fresh }: ReadOptions = {}): Promise<TeamWeekPoints[]> {
  const rosterMap = await fetchRosterMap(leagueId)
  const perWeek = await Promise.all(
    weeks.map(async (week) => {
      const entries = await sleeperGet<SleeperMatchupEntry[]>(`/league/${leagueId}/matchups/${week}`, { fresh })
      if (!Array.isArray(entries)) throw new Error(`Sleeper league/${leagueId}/matchups/${week}: not an array`)
      return entries.flatMap((e) => {
        const memberId = rosterMap.get(e.roster_id)
        return memberId === undefined ? [] : [{ week, memberId, points: e.points ?? 0 }]
      })
    }),
  )
  return perWeek.flat()
}

// ── Live box score (fetched lazily, only when a matchup card is clicked) ───────────────────────
// Mirrors scripts/backfill-lineups.mjs's starters/bench zipping, at request time instead of offline.
// Player NAME resolution intentionally skips the season-accurate NFLverse team lookup that script
// does (extra CSV fetch, only meaningful for historical box scores) — `team` is left unresolved
// here and filled from the week's projections instead (selectors/liveProjection.ts withNflTeams).

const BENCH_SLOTS = new Set(['BN', 'IR', 'TAXI'])

interface SleeperFullMatchupEntry {
  roster_id: number
  starters?: string[]
  starters_points?: number[]
  players?: string[]
  players_points?: Record<string, number>
}

/** Sleeper marks an empty starting slot with player id "0"; it becomes `null` in its place. */
function zipStarters(ids: string[], points: number[]): (LineupPlayer | null)[] {
  return ids.map((playerId, i) => (playerId && playerId !== '0' ? { playerId, points: points[i] ?? 0 } : null))
}

/** Everyone rostered but not started, split into the bench proper and injured reserve. */
function nonStarters(entry: SleeperFullMatchupEntry, reserve: ReadonlySet<string>): Pick<TeamLineup, 'bench' | 'reserve'> {
  const starting = new Set(entry.starters ?? [])
  const rest = (entry.players ?? [])
    .filter((id) => id && id !== '0' && !starting.has(id))
    .map((id) => ({ playerId: id, points: entry.players_points?.[id] ?? 0 }))
  return { bench: rest.filter((p) => !reserve.has(p.playerId)), reserve: rest.filter((p) => reserve.has(p.playerId)) }
}

function lineupFor(memberId: string, rosterId: number, entries: SleeperFullMatchupEntry[], reserve: ReadonlySet<string>): TeamLineup {
  const entry = entries.find((e) => e.roster_id === rosterId)
  if (!entry) return { memberId, starters: [], bench: [], reserve: [] }
  return { memberId, starters: zipStarters(entry.starters ?? [], entry.starters_points ?? []), ...nonStarters(entry, reserve) }
}

interface SleeperLeague {
  roster_positions?: string[]
  scoring_settings?: Record<string, number>
}

/** Every mapped team's starters + bench for one week, with the league's slots and scoring rules. */
export interface LiveWeekLineups {
  slots: string[]
  /** Points per stat (rec: 0.5, pass_td: 4.1, …) — what turns a projected stat line into points. */
  scoring: Record<string, number>
  teams: TeamLineup[]
}

export async function fetchLiveWeekLineups(leagueId: string, week: number, { fresh }: ReadOptions = {}): Promise<LiveWeekLineups> {
  const [rosters, league, entries] = await Promise.all([
    fetchRosters(leagueId, IR_MAX_AGE),
    sleeperGet<SleeperLeague>(`/league/${leagueId}`, FOR_THE_VISIT),
    sleeperGet<SleeperFullMatchupEntry[]>(`/league/${leagueId}/matchups/${week}`, { fresh }),
  ])
  if (!Array.isArray(entries)) throw new Error(`Sleeper league/${leagueId}/matchups/${week}: not an array`)
  // IR as it stands NOW (all Sleeper exposes) — right for the week being played and those to come,
  // which is all a live lineup is ever fetched for.
  const reserveOf = new Map(rosters.map((r) => [r.roster_id, new Set(r.reserve ?? [])]))
  return {
    slots: (league.roster_positions ?? []).filter((s) => !BENCH_SLOTS.has(s)),
    scoring: league.scoring_settings ?? {},
    teams: [...rosterMapOf(rosters)].map(([rosterId, memberId]) => lineupFor(memberId, rosterId, entries, reserveOf.get(rosterId) ?? new Set())),
  }
}

export interface LiveLineups extends Omit<LiveWeekLineups, 'teams'> {
  teams: [TeamLineup, TeamLineup]
}

/**
 * Starters + bench for one game (the two named members), for the live box-score modal. Each team is
 * read from its own league (`leagueIds`, in `memberIds` order): the same league twice for a league
 * game, two different ones for a Cup game. A league named twice is read once. The slots and scoring
 * come from the first team's league; every FFU league uses the same ones.
 */
export async function fetchLiveLineups(leagueIds: readonly [string, string], week: number, memberIds: [string, string], options: ReadOptions = {}): Promise<LiveLineups> {
  const [l0, l1] = leagueIds
  const first = fetchLiveWeekLineups(l0, week, options)
  const [a, b] = await Promise.all([first, l1 === l0 ? first : fetchLiveWeekLineups(l1, week, options)])
  const [m0, m1] = memberIds
  const lineupOf = (memberId: string, { teams }: LiveWeekLineups): TeamLineup =>
    teams.find((t) => t.memberId === memberId) ?? { memberId, starters: [], bench: [], reserve: [] }
  return { slots: a.slots, scoring: a.scoring, teams: [lineupOf(m0, a), lineupOf(m1, b)] }
}

interface RawSleeperPlayer {
  full_name?: string
  first_name?: string
  last_name?: string
  position?: string
}

// Sleeper's full player map is a single ~2.5MB (gzipped; ~15MB raw) payload — the last resort for a
// name, fetched at most once per session. Almost every name resolves before it: from the static
// players.json, then from the week's projections, which the box score loads anyway and which name
// every player they project (so this season's new pickups too).
let allPlayersPromise: Promise<Record<string, RawSleeperPlayer>> | undefined

/** Names from the week's projections; nothing if that (undocumented) feed fails. */
async function namesFromProjections(ids: string[], { year, week }: { year: string; week: number }): Promise<PlayerMap> {
  const projections = await fetchWeekProjections(year, week).catch((): Record<string, PlayerProjection> => ({}))
  const out: PlayerMap = {}
  for (const id of ids) {
    const player = projections[id]?.player
    if (player) out[id] = player
  }
  return out
}

/**
 * Resolves ids missing from `known` (the static players map): from the week's projections first,
 * and only what they don't name from Sleeper's full player directory.
 */
export async function fetchMissingPlayers(ids: string[], known: PlayerMap, week: { year: string; week: number }): Promise<PlayerMap> {
  const unknown = ids.filter((id) => !(id in known))
  if (unknown.length === 0) return {}
  const projected = await namesFromProjections(unknown, week)
  const missing = unknown.filter((id) => !(id in projected))
  if (missing.length === 0) return projected
  if (!allPlayersPromise) {
    allPlayersPromise = sleeperGet<Record<string, RawSleeperPlayer>>('/players/nfl')
    // Don't cache a failure — clear so the next box-score open retries instead of failing all session.
    allPlayersPromise.catch(() => (allPlayersPromise = undefined))
  }
  const all = await allPlayersPromise
  const out: PlayerMap = { ...projected }
  for (const id of missing) {
    const p = all[id]
    if (!p) continue
    out[id] = { name: p.full_name || [p.first_name, p.last_name].filter(Boolean).join(' ') || id, position: p.position ?? '?' }
  }
  return out
}
