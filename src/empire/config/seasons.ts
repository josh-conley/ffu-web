import type { SeasonEntry } from './types'

/**
 * The dynasty's seasons, oldest first. Sleeper renews the league each year under a new id (each
 * season's league points back at the last through `previous_league_id`); add the new one here when
 * the league renews, then run `npm run sync`.
 */
export const SEASONS: readonly SeasonEntry[] = [
  { year: '2019', sleeperLeagueId: '386673412220649472' },
  { year: '2020', sleeperLeagueId: '519983470086897664' },
  { year: '2021', sleeperLeagueId: '650046373944709120' },
  { year: '2022', sleeperLeagueId: '798358739219501056' },
  { year: '2023', sleeperLeagueId: '917514384199598080' },
  { year: '2024', sleeperLeagueId: '1048284190992691200' },
  { year: '2025', sleeperLeagueId: '1185989147151491072' },
  { year: '2026', sleeperLeagueId: '1321562741332246528' },
]

/**
 * The season read straight from Sleeper in the browser (live scores), instead of from the synced
 * files in public/data. Set it to the year in progress; null once that season is complete and
 * synced, which makes the site fully static until the next one starts. See DECISIONS 2026-12-21.
 */
export const LIVE_YEAR: string | null = '2026'

export function getSeasonEntry(year: string): SeasonEntry | undefined {
  return SEASONS.find((s) => s.year === year)
}
