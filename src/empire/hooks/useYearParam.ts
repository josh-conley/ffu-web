import type { SeasonSummary } from '@/empire/data'
import { useSeasons } from './useData'
import { useUrlState } from './useUrlState'

export interface YearParam {
  seasons: SeasonSummary[] | undefined
  /** The season in the URL if there is one, else the latest; undefined until the list loads. */
  year: string | undefined
  setYear: (year: string) => void
  error: Error | undefined
}

/** The `?year=` every season page shares, defaulting to the latest season. */
export function useYearParam(): YearParam {
  const seasons = useSeasons()
  const latest = seasons.data?.at(-1)?.year ?? ''
  const [raw, setYear] = useUrlState('year', latest)
  const known = seasons.data?.some((s) => s.year === raw)
  return { seasons: seasons.data, year: seasons.data ? (known ? raw : latest) : undefined, setYear, error: seasons.error }
}
