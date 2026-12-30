import { useMemo } from 'react'
import type { SeasonData } from '@/data'
import type { SeasonAwardsResult } from '@/selectors'
import { useCareerData, usePlayers, useYearLineups } from '@/hooks/useLeagueData'
import { useUrlState } from '@/hooks/useUrlState'
import { seasonAwards } from '@/selectors'
import { ChampionCards } from '@/components/awards/ChampionCards'
import { AwardsGrid } from '@/components/awards/AwardsGrid'
import { FinalStandingsCards } from '@/components/awards/FinalStandingsCards'
import { MilestonesAwards } from '@/components/awards/MilestonesAwards'
import { SELECT } from '@/components/controls'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { ErrorMessage } from '@/components/ErrorMessage'

const SECTION = 'text-sm font-bold uppercase tracking-widest text-muted'

/** Years with a decided champion (finalPlacement 1) — the seasons that can have a yearbook. */
function completedYears(seasons: readonly SeasonData[]): string[] {
  const years = new Set<string>()
  for (const season of seasons) {
    if (season.teams.some((team) => team.finalPlacement === 1)) years.add(season.year)
  }
  return [...years].sort().reverse()
}

const pickYear = (years: readonly string[], param: string) => (years.includes(param) ? param : (years[0] ?? ''))
const hasYear = (year: string) => year !== ''
function firstError(...errors: (Error | undefined)[]): Error | undefined {
  return errors.find((error) => error !== undefined)
}

function YearPicker({ years, year, onYear }: { years: readonly string[]; year: string; onYear: (year: string) => void }) {
  if (years.length < 2) return null
  return (
    <label className="flex items-center gap-2 text-sm font-medium">
      <span className="text-muted">Season</span>
      <select className={SELECT} value={year} onChange={(e) => onYear(e.target.value)} aria-label="Season">
        {years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    </label>
  )
}

function AwardsBody({ awards }: { awards: SeasonAwardsResult }) {
  return (
    <>
      <section className="space-y-3">
        <h2 className={SECTION}>Champions</h2>
        <ChampionCards leagues={awards.leagues} year={awards.year} />
      </section>
      <section className="space-y-3">
        <h2 className={SECTION}>Awards</h2>
        <AwardsGrid awards={awards} year={awards.year} />
      </section>
      <section className="space-y-3">
        <h2 className={SECTION}>Final Standings</h2>
        <FinalStandingsCards leagues={awards.leagues} year={awards.year} />
      </section>
      <section className="space-y-3">
        <h2 className={SECTION}>Milestones Reached</h2>
        <MilestonesAwards milestones={awards.milestones} year={awards.year} />
      </section>
      <p className="max-w-3xl text-sm text-muted">
        Game awards cover the regular season. Lineup efficiency uses every week with lineup data. Promoted
        and relegated reflect each team&apos;s move after the season.
      </p>
    </>
  )
}

/**
 * The Year in FFU — one completed season's champions, award winners, final standings and career
 * milestones, derived from the season files, lineups and Cup history the rest of the site reads.
 */
export function SeasonAwards() {
  const { seasons, tournaments, loading, error } = useCareerData()
  const [yearParam, setYear] = useUrlState('year', '')
  const years = useMemo(() => completedYears(seasons ?? []), [seasons])
  const year = pickYear(years, yearParam)
  // Only the selected season's lineups/players are fetched; years before lineups existed get [].
  const lineups = useYearLineups(year, hasYear(year))
  const players = usePlayers(hasYear(year))
  const awards = useMemo(
    () =>
      hasYear(year) && seasons !== undefined
        ? seasonAwards({ seasons, tournaments, lineups: lineups.data ?? [], players: players.data, year })
        : undefined,
    [seasons, tournaments, lineups.data, players.data, year],
  )

  if (loading || lineups.loading || players.loading) return <LoadingSpinner />
  const failure = firstError(error, lineups.error, players.error)
  if (failure !== undefined) return <ErrorMessage error={failure} />
  if (seasons === undefined) return <ErrorMessage error="No data" />

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold uppercase tracking-tight">Season Awards</h1>
          {hasYear(year) && <p className="text-sm text-muted">The Year in FFU · {year}</p>}
        </div>
        <YearPicker years={years} year={year} onYear={setYear} />
      </div>
      {awards === undefined ? <p className="text-muted">No completed seasons yet.</p> : <AwardsBody awards={awards} />}
    </div>
  )
}
