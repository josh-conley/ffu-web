import type { RawDraftWithPicks } from './drafts'
import type { RawBracketMatch, RawDraft, RawDraftPick, RawLeague, RawMatchup, RawRoster, RawSeason, RawTradedPick, RawTransaction, RawUser } from './raw'
import { playoffRounds, seasonWeeks } from './season'

/**
 * A read from Sleeper's API, path relative to https://api.sleeper.app/v1. The transport is the
 * caller's: Node's fetch in the sync script, the browser's cached client for the live season.
 * `fresh`: the answer must be current (a week being scored right now), not a cached copy.
 * `final`: the answer won't change any more (a finished week), so a cached copy is always fine.
 */
export type SleeperGet = <T>(path: string, options?: { fresh?: boolean; final?: boolean }) => Promise<T>

/** Sleeper files transactions by league week, 1-18; offseason moves land in week 1. */
const TRANSACTION_WEEKS = Array.from({ length: 18 }, (_, i) => i + 1)

const weeksUpTo = (last: number) => Array.from({ length: last }, (_, i) => i + 1)

export async function fetchRawTransactions(get: SleeperGet, leagueId: string): Promise<RawTransaction[]> {
  const weeks = await Promise.all(TRANSACTION_WEEKS.map((w) => get<RawTransaction[] | null>(`/league/${leagueId}/transactions/${w}`)))
  return weeks.flatMap((w) => w ?? [])
}

/**
 * A league's drafts with their picks. Each draft is re-read on its own: the league's draft list
 * can leave out `slot_to_roster_id` (it does for both 2019 drafts), and that map is the only
 * record of whose pick each slot originally was.
 */
export async function fetchRawDrafts(get: SleeperGet, leagueId: string): Promise<RawDraftWithPicks[]> {
  const listed = (await get<RawDraft[] | null>(`/league/${leagueId}/drafts`)) ?? []
  return Promise.all(
    listed.map(async ({ draft_id }) => {
      const [draft, picks] = await Promise.all([get<RawDraft>(`/draft/${draft_id}`), get<RawDraftPick[] | null>(`/draft/${draft_id}/picks`)])
      return { draft, picks: picks ?? [] }
    }),
  )
}

/** The league and its season-level reads. Sleeper answers null for what doesn't exist yet (a bracket before the playoffs). */
async function fetchLeague(get: SleeperGet, base: string) {
  const [league, users, rosters, winners, losers, tradedPicks] = await Promise.all([
    get<RawLeague | null>(base),
    get<RawUser[] | null>(`${base}/users`),
    get<RawRoster[] | null>(`${base}/rosters`),
    get<RawBracketMatch[] | null>(`${base}/winners_bracket`),
    get<RawBracketMatch[] | null>(`${base}/losers_bracket`),
    get<RawTradedPick[] | null>(`${base}/traded_picks`),
  ])
  if (!league?.league_id) throw new Error(`Sleeper has no league at ${base}`)
  return { league, users: users ?? [], rosters: rosters ?? [], winners: winners ?? [], losers: losers ?? [], tradedPicks: tradedPicks ?? [] }
}

/**
 * Everything the season normalizer needs. Matchups run from week 1 to the week being played (or
 * the last playoff week, once the season is over); the week being played is read fresh. The
 * evidence for rosters without an owner (moves and draft picks) is only fetched when some roster
 * has none, unless `withEvidence` asks for it anyway (the sync writes both out regardless).
 */
export async function fetchRawSeason(get: SleeperGet, leagueId: string, { withEvidence = false } = {}): Promise<RawSeason> {
  const base = `/league/${leagueId}`
  const basics = await fetchLeague(get, base)
  const live = basics.league.status === 'in_season' || basics.league.status === 'post_season'
  const nflWeek = live ? ((await get<{ leg?: number } | null>('/state/nfl'))?.leg ?? null) : null
  const { lastWeek, lastFinalWeek, currentWeek } = seasonWeeks(basics.league, playoffRounds(basics.league, basics.winners), nflWeek)
  const weekly = await Promise.all(
    weeksUpTo(lastWeek).map((w) => get<RawMatchup[] | null>(`${base}/matchups/${w}`, { fresh: w === currentWeek, final: w <= lastFinalWeek })),
  )
  const needEvidence = withEvidence || basics.rosters.some((r) => !r.owner_id)
  const [transactions, drafts] = needEvidence ? await Promise.all([fetchRawTransactions(get, leagueId), fetchRawDrafts(get, leagueId)]) : [[], []]
  return { ...basics, matchups: [[], ...weekly.map((w) => w ?? [])], transactions, draftPicks: drafts.flatMap((d) => d.picks), nflWeek }
}
