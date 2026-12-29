import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { tierRank, tiersForYear, type Tier } from '@/config'
import { useAllSeasons } from '@/hooks/useLeagueData'
import { useUpdateUrlParams } from '@/hooks/useUrlState'
import { allPlayGrid } from '@/selectors'
import { ALL_SCOPE, AllPlayControls, type LeagueScope } from '@/components/AllPlayControls'
import { AllPlayGridTable } from '@/components/AllPlayGridTable'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { ErrorMessage } from '@/components/ErrorMessage'

/** Resolve the URL's year/league params against what the data actually offers. */
function resolveScope(params: URLSearchParams, years: string[], allTiers: Tier[]) {
  const yearParam = params.get('year')
  const year = yearParam === ALL_SCOPE || (yearParam !== null && years.includes(yearParam)) ? yearParam : (years[0] ?? '')
  const available = year === ALL_SCOPE ? allTiers : tiersForYear(year)

  const leagueParam = params.get('league')
  const league: LeagueScope =
    leagueParam === ALL_SCOPE
      ? ALL_SCOPE
      : available.includes(leagueParam as Tier)
        ? (leagueParam as Tier)
        : (available[0] ?? ALL_SCOPE)
  return { year, available, league }
}

/**
 * All-play head-to-head: every team in the chosen scope against every other, from their weekly
 * scores rather than the schedule. All time and All leagues are the widest scopes; the defaults
 * are the newest season and Premier, like the season pages.
 */
export function AllPlayH2H() {
  const { data: seasons, loading, error } = useAllSeasons()
  const all = useMemo(() => seasons ?? [], [seasons])
  const years = useMemo(() => [...new Set(all.map((s) => s.year))].sort().reverse(), [all])
  const allTiers = useMemo(
    () => [...new Set(all.map((s) => s.tier))].sort((a, b) => tierRank(a) - tierRank(b)),
    [all],
  )

  const [params] = useSearchParams()
  const update = useUpdateUrlParams()
  const { year, available, league } = resolveScope(params, years, allTiers)

  const scoped = useMemo(
    () => all.filter((s) => (year === ALL_SCOPE || s.year === year) && (league === ALL_SCOPE || s.tier === league)),
    [all, year, league],
  )
  const grid = useMemo(() => allPlayGrid(scoped), [scoped])

  const onYear = (nextYear: string) => {
    const nextAvailable = nextYear === ALL_SCOPE ? allTiers : tiersForYear(nextYear)
    const nextLeague =
      league === ALL_SCOPE || nextAvailable.includes(league as Tier)
        ? league
        : (nextAvailable[0] ?? ALL_SCOPE)
    update({ year: nextYear, league: nextLeague })
  }
  const onLeague = (nextLeague: LeagueScope) => update({ league: nextLeague })

  if (loading) return <LoadingSpinner />
  if (error || !seasons) return <ErrorMessage error={error ?? 'No data'} />

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold uppercase tracking-tight">All-Play H2H</h1>
        <AllPlayControls
          years={years}
          year={year}
          league={league}
          availableLeagues={available}
          onYear={onYear}
          onLeague={onLeague}
        />
      </div>
      <p className="max-w-3xl text-sm text-muted">
        Every team against every other, as if they played each other every week. A cell is the row
        team&apos;s record against the column team from comparing their regular-season scores in the
        weeks both played in this scope.
      </p>

      {grid.teams.length === 0 || grid.weeks === 0 ? (
        <p className="text-muted">No regular-season games in this scope yet.</p>
      ) : (
        <>
          <p className="text-sm text-muted">
            <strong className="tabular-nums text-text">{grid.teams.length}</strong> teams ·{' '}
            <strong className="tabular-nums text-text">{grid.weeks}</strong> regular-season{' '}
            {grid.weeks === 1 ? 'week' : 'weeks'} in scope
          </p>
          <AllPlayGridTable grid={grid} year={year === ALL_SCOPE ? undefined : year} />
          <p className="max-w-3xl text-sm text-muted">
            Read across a row for that team&apos;s all-play record; the diagonal is the team itself.
            Playoffs and the FFU Cup are left out — not every team plays them, and an all-play week
            compares the regular-season score every team has. A dash means the pair had no week in
            common in this scope.
          </p>
        </>
      )}
    </div>
  )
}
