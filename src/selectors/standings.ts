import type { SeasonData, SeasonTeam } from '@/data/types'
import { championOf, finalPlaces, playoffTeams } from './placements'
import { teamResults, winPct, type TeamResults } from './records'

export interface StandingRow {
  team: SeasonTeam
  results: TeamResults
  /** Final place 1-12, once the placement game that decides it is played. */
  place: number | null
  playoffs: boolean
  champion: boolean
}

export type StandingsOrder = 'record' | 'finish'

const byRecord = (a: StandingRow, b: StandingRow) => winPct(b.team.record) - winPct(a.team.record) || b.team.pointsFor - a.team.pointsFor

/** Finished teams by place, ahead of any still to be placed (by record). */
const byFinish = (a: StandingRow, b: StandingRow) => (a.place ?? Infinity) - (b.place ?? Infinity) || byRecord(a, b)

/**
 * The season's table. `record`: by Sleeper's W-L (median games included), then points, which is
 * how Sleeper orders its own standings. It isn't the playoff seeding: Sleeper's seeding also puts
 * division winners in, and doesn't store the seeds (see DECISIONS). `finish`: by final place.
 */
export function standings(season: SeasonData, order: StandingsOrder): StandingRow[] {
  const results = teamResults(season)
  const places = finalPlaces(season)
  const inPlayoffs = playoffTeams(season)
  const champion = championOf(season)
  const rows = season.teams.map((team) => ({
    team,
    results: results.get(team.rosterId)!,
    place: places.get(team.rosterId) ?? null,
    playoffs: inPlayoffs.has(team.rosterId),
    champion: team.rosterId === champion,
  }))
  return rows.sort(order === 'finish' ? byFinish : byRecord)
}

/** Finish order once every place is decided, record order until then. */
export const defaultStandingsOrder = (season: SeasonData): StandingsOrder => (season.status === 'complete' ? 'finish' : 'record')
