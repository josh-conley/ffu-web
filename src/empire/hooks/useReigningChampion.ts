import { getSeasonEntry } from '@/empire/config'
import type { SeasonData } from '@/empire/data'
import { reigningChampion } from '@/empire/selectors'
import { useSeason } from './useData'

/** A season's defending champion (its roster), reading the season before it; null until known, or if there's none. */
export function useReigningChampion(season: SeasonData | undefined): number | null {
  const previousYear = season ? String(Number(season.year) - 1) : undefined
  const previous = useSeason(previousYear && getSeasonEntry(previousYear) ? previousYear : undefined)
  return season ? reigningChampion(previous.data, season) : null
}
