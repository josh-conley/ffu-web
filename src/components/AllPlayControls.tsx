import { useId } from 'react'
import type { Tier } from '@/config'
import { LEAGUE_STYLES } from './leagues'
import { SELECT, leagueSegButton, segButton } from './controls'

export const ALL_SCOPE = 'ALL'
export type LeagueScope = Tier | 'ALL'

/**
 * The All-Play H2H page's two filters: which season(s) and which league(s) feed the grid. The
 * league choices follow what existed in the chosen year (Masters arrived in 2022), plus All
 * leagues — and All time is the first year option.
 */
export function AllPlayControls({
  years,
  year,
  league,
  availableLeagues,
  onYear,
  onLeague,
}: {
  /** Descending, newest first. */
  years: string[]
  /** A year from `years`, or ALL_SCOPE for all time. */
  year: string
  /** A tier from `availableLeagues`, or ALL_SCOPE for every available league. */
  league: LeagueScope
  availableLeagues: readonly Tier[]
  onYear: (year: string) => void
  onLeague: (league: LeagueScope) => void
}) {
  const leagueLabelId = useId()
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="flex flex-col gap-1">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">Year</span>
        <select value={year} onChange={(e) => onYear(e.target.value)} aria-label="Year" className={`${SELECT} w-32`}>
          <option value={ALL_SCOPE}>All time</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </label>
      <div className="flex flex-col gap-1">
        <span id={leagueLabelId} className="text-xs font-semibold uppercase tracking-wide text-muted">
          League
        </span>
        <div role="group" aria-labelledby={leagueLabelId} className="flex flex-wrap gap-1">
          <button
            type="button"
            aria-pressed={league === ALL_SCOPE}
            onClick={() => onLeague(ALL_SCOPE)}
            className={segButton(league === ALL_SCOPE)}
          >
            All leagues
          </button>
          {availableLeagues.map((tier) => (
            <button
              key={tier}
              type="button"
              aria-pressed={league === tier}
              onClick={() => onLeague(tier)}
              className={leagueSegButton(tier, league === tier)}
            >
              {LEAGUE_STYLES[tier].label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
