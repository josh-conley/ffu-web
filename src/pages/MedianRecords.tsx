import { useMemo } from 'react'
import type { SeasonData } from '@/data'
import { useSeasonView } from '@/hooks/useSeasonView'
import { medianRecords } from '@/selectors'
import { SeasonLeaguePicker } from '@/components/SeasonLeaguePicker'
import { MedianRecordsTable } from '@/components/median/MedianRecordsTable'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { ErrorMessage } from '@/components/ErrorMessage'

function MedianContent({ season, year }: { season: SeasonData; year: string }) {
  const rows = useMemo(() => medianRecords(season), [season])
  if (rows.length === 0) {
    return <p className="text-sm text-muted">No game-by-game scores for this season, so there is no weekly median to play.</p>
  }
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted">
        Each week every team also plays the league median: a win for scoring above it, a loss below. Regular season
        only. Ranked by the combined record, then points for.
      </p>
      <MedianRecordsTable rows={rows} year={year} />
    </div>
  )
}

/**
 * What-if: every regular-season record with a weekly game against the league median added.
 * Unlisted (reachable by URL only, not in the nav): Josh asked for it for his own eyes.
 */
export function MedianRecords() {
  const { years, year, tier, setYear, setTier, season, loading, error } = useSeasonView()
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold uppercase tracking-tight">Median Records</h1>
        {years.length > 0 && <SeasonLeaguePicker years={years} year={year} tier={tier} onYear={setYear} onTier={setTier} />}
      </div>
      {loading && <LoadingSpinner />}
      {error && <ErrorMessage error={error} />}
      {season && <MedianContent season={season} year={year} />}
    </div>
  )
}
