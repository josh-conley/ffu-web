import { useMemo } from 'react'
import type { Tier } from '@/config'
import { fetchLiveWeeksGames, type Game, type SeasonData } from '@/data'
import { projectedSeeding, unfiledRegularWeeks, withUnfiledGames, type PlayoffScope, type SeedRow } from '@/selectors'
import { useAsyncData } from './useAsyncData'
import { useYearSeasons } from './useLeagueData'
import { useYearDrafts } from './useYearDrafts'

export interface LeagueSeeds {
  tier: Tier
  season: SeasonData
  rows: SeedRow[]
}

type GamesByTier = Partial<Record<Tier, Game[]>>

/** Sleeper's games for whatever regular-season weeks each league's file is still missing. */
async function readUnfiled(seasons: readonly SeasonData[], leagueIds: Record<Tier, string>): Promise<GamesByTier> {
  const entries = await Promise.all(
    seasons.map(async (s) => {
      const weeks = unfiledRegularWeeks(s)
      return [s.tier, weeks.length === 0 ? [] : await fetchLiveWeeksGames(leagueIds[s.tier], weeks)] as const
    }),
  )
  return Object.fromEntries(entries)
}

/**
 * Each league's final seeds, by the same code and data as the Playoff Machine: the season file, the
 * draft for the last tiebreak, and (for the hours between Sleeper's rollover and the Tuesday refresh)
 * Sleeper's games for a regular-season week the file doesn't have yet.
 */
export function usePlayoffSeeds(scope: PlayoffScope | undefined): { leagues: LeagueSeeds[]; loading: boolean; error: Error | undefined } {
  const year = scope?.year ?? ''
  const seasons = useYearSeasons(year, scope !== undefined)
  const { drafts, loading: draftsLoading } = useYearDrafts(year, scope !== undefined)
  const unfiledKey = (seasons.data ?? []).flatMap((s) => unfiledRegularWeeks(s).map((w) => `${s.tier}${w}`)).join(',')
  const needsLive = unfiledKey !== ''
  const unfiled = useAsyncData(`playoff-unfiled:${year}:${unfiledKey}`, () => readUnfiled(seasons.data ?? [], scope!.leagueIds), scope !== undefined && needsLive)

  const leagues = useMemo(() => {
    if (!seasons.data || (needsLive && !unfiled.data)) return []
    return seasons.data.map((season) => {
      const draftSlots = drafts.find((d) => d.tier === season.tier)?.draftOrder ?? {}
      const topped = withUnfiledGames(season, unfiled.data?.[season.tier] ?? [])
      return { tier: season.tier, season: topped, rows: projectedSeeding(topped, {}, draftSlots) }
    })
  }, [seasons.data, drafts, needsLive, unfiled.data])

  return {
    leagues,
    loading: scope !== undefined && (seasons.loading || draftsLoading || (needsLive && unfiled.loading)),
    error: seasons.error ?? unfiled.error,
  }
}
