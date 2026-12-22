import type { SeasonData, SeasonTeam } from '@/empire/data/types'
import { championOf, finalPlaces, playoffTeams } from './placements'
import { teamResults, type TeamResults } from './records'
import { seeds } from './seeds'

export interface StandingRow {
  team: SeasonTeam
  results: TeamResults
  /** Seed 1-12 by the bylaws (division champions first; see seeds.ts), on the records so far. */
  seed: number
  /** Final place 1-12, once the placement game that decides it is played. */
  place: number | null
  playoffs: boolean
  champion: boolean
}

export type StandingsOrder = 'record' | 'finish'

const bySeed = (a: StandingRow, b: StandingRow) => a.seed - b.seed

/** Finished teams by place, ahead of any still to be placed (by record). */
const byFinish = (a: StandingRow, b: StandingRow) => (a.place ?? Infinity) - (b.place ?? Infinity) || bySeed(a, b)

/**
 * The season's table. `record`: by seed, the bylaws' 1-12 order (division champions first, then
 * record and points; see seeds.ts). `finish`: by final place.
 */
export function standings(season: SeasonData, order: StandingsOrder): StandingRow[] {
  const results = teamResults(season)
  const places = finalPlaces(season)
  const inPlayoffs = playoffTeams(season)
  const champion = championOf(season)
  const seedOf = seeds(season)
  const rows = season.teams.map((team) => ({
    team,
    results: results.get(team.rosterId)!,
    seed: seedOf.get(team.rosterId)!,
    place: places.get(team.rosterId) ?? null,
    playoffs: inPlayoffs.has(team.rosterId),
    champion: team.rosterId === champion,
  }))
  return rows.sort(order === 'finish' ? byFinish : bySeed)
}

/** Finish order once every place is decided, record order until then. */
export const defaultStandingsOrder = (season: SeasonData): StandingsOrder => (season.status === 'complete' ? 'finish' : 'record')
