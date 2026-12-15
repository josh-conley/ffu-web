import { useMemo } from 'react'
import type { Tier } from '@/config'
import { fetchLiveTeamPoints, type NflGameClock, type TeamWeekPoints } from '@/data'
import { playoffScope, toPlayoffWeeks, type PlayoffScope, type PlayoffWeek } from '@/selectors'
import { useAsyncData } from './useAsyncData'
import { usePoll } from './usePoll'
import { liveScoreInterval, readFresh, readGameClocks } from './liveScoreRead'
import { useNflState } from './useNflState'

export interface LivePlayoffs {
  /** The playoffs of the live season, once Sleeper is past its regular season. */
  scope: PlayoffScope | undefined
  /** Each league's playoff weeks so far, with every team's points in each. */
  weeks: Partial<Record<Tier, PlayoffWeek[]>>
  loading: boolean
  error: Error | undefined
}

type PointsByTier = Partial<Record<Tier, TeamWeekPoints[]>>

async function readPoints(leagueIds: Record<Tier, string>, weeks: readonly number[], fresh = false): Promise<PointsByTier> {
  const tiers = Object.keys(leagueIds) as Tier[]
  const entries = await Promise.all(tiers.map(async (tier) => [tier, await fetchLiveTeamPoints(leagueIds[tier], weeks, { fresh })] as const))
  return Object.fromEntries(entries)
}

interface CurrentRead {
  points: PointsByTier
  /** The NFL games as they stood for this read: they decide when the next one happens. */
  clocks: NflGameClock[] | undefined
}

/** The week being played, read past Sleeper's CDN while its games are on. */
async function readCurrent(year: string, leagueIds: Record<Tier, string>, week: number): Promise<CurrentRead> {
  const clocks = await readGameClocks(year, week)
  return { points: await readPoints(leagueIds, [week], readFresh(clocks, false)), clocks }
}

/** Each league's playoff weeks: the finished ones' points and the current week's latest read. */
function byTier(scope: PlayoffScope | undefined, done: PointsByTier | undefined, current: PointsByTier | undefined): Partial<Record<Tier, PlayoffWeek[]>> {
  if (!scope) return {}
  const tiers = Object.keys(scope.leagueIds) as Tier[]
  return Object.fromEntries(tiers.map((tier) => [tier, toPlayoffWeeks([...(done?.[tier] ?? []), ...(current?.[tier] ?? [])], scope.done)]))
}

/** Which reads to make, and the key that changes whenever Sleeper moves on a week. */
function readPlan(scope: PlayoffScope | undefined, poll: boolean) {
  return {
    readsDone: scope !== undefined && scope.done.length > 0,
    readsCurrent: scope?.current !== undefined && poll,
    key: scope ? `${scope.year}:${scope.done.join(',')}:${scope.current ?? ''}` : '',
  }
}

/**
 * The live season's playoff scores for the home page: the finished playoff weeks read once, the
 * week being played re-read on the same schedule as the regular season's live block (every minute
 * while NFL games are on, waking for the next kickoff otherwise; see liveScoreRead).
 */
export function useLivePlayoffs({ poll }: { poll: boolean }): LivePlayoffs {
  const state = useNflState()
  const scope = useMemo(() => playoffScope(state.data), [state.data])
  const { readsDone, readsCurrent, key } = readPlan(scope, poll)

  const done = useAsyncData(`playoff-done:${key}`, () => readPoints(scope!.leagueIds, scope!.done), readsDone)
  const live = usePoll(`playoff-current:${key}`, () => readCurrent(scope!.year, scope!.leagueIds, scope!.current!), readsCurrent, liveScoreInterval)
  const weeks = useMemo(() => byTier(scope, done.data, live.data?.points), [scope, done.data, live.data])

  const waiting = (readsDone && done.loading) || (readsCurrent && live.data === undefined && live.error === undefined)
  return { scope, weeks, loading: state.loading || waiting, error: state.error ?? done.error ?? live.error }
}
