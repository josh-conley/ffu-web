import { LIVE_YEAR } from '@/empire/config'
import { provider } from '@/empire/data'
import type { PlayerMap, SeasonData, SeasonDrafts, SeasonLineups, SeasonSummary, SeasonTransactions, SecondChanceDraft } from '@/empire/data'
import { failed, useAsyncData, type AsyncState } from './useAsyncData'
import { useLiveTick } from './useLiveTick'

// One hook per provider call. The provider caches, so any number of components can ask for the
// same season and share one read.

export function useSeasons(): AsyncState<SeasonSummary[]> {
  return useAsyncData('seasons', () => provider.getSeasons())
}

/** The live season re-reads every minute (see useLiveTick); a synced one is read once. */
export function useSeason(year: string | undefined): AsyncState<SeasonData> {
  const live = year !== undefined && year === LIVE_YEAR
  const tick = useLiveTick(live)
  return useAsyncData(`season:${year}:${live ? tick : ''}`, () => provider.getSeason(year!), year !== undefined, { keepPrevious: live })
}

export function useLineups(year: string, enabled = true, refreshKey = ''): AsyncState<SeasonLineups> {
  return useAsyncData(`lineups:${year}:${refreshKey}`, () => provider.getLineups(year), enabled, { keepPrevious: true })
}

export function useDrafts(year: string | undefined): AsyncState<SeasonDrafts> {
  return useAsyncData(`drafts:${year}`, () => provider.getDrafts(year!), year !== undefined)
}

export function useTransactions(year: string | undefined): AsyncState<SeasonTransactions> {
  return useAsyncData(`transactions:${year}`, () => provider.getTransactions(year!), year !== undefined)
}

export function usePlayers(ids: readonly string[] = []): AsyncState<PlayerMap> {
  return useAsyncData(`players:${ids.join(',')}`, () => provider.getPlayers(ids), true, { keepPrevious: true })
}

/** Every season, for the views that span them all (members, champions). */
export function useAllSeasons(): AsyncState<SeasonData[]> {
  const seasons = useSeasons()
  const years = seasons.data?.map((s) => s.year) ?? []
  const all = useAsyncData(`all:${years.join(',')}`, () => Promise.all(years.map((y) => provider.getSeason(y))), seasons.data !== undefined)
  return seasons.error ? failed(seasons.error) : all
}

export function useSecondChanceDrafts(): AsyncState<SecondChanceDraft[]> {
  return useAsyncData('second-chance', () => provider.getSecondChanceDrafts())
}
