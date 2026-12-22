import type { LineupPlayer, SeasonLineups, TeamLineup, WeekLineups } from '@/empire/data/types'
import type { RawMatchup } from './raw'

/** Sleeper's marker for a starting slot left empty. */
const EMPTY_SLOT = '0'

function teamLineup(m: RawMatchup): TeamLineup {
  const starters = m.starters ?? []
  const pointsOf = (id: string) => m.players_points?.[id] ?? 0
  const starting = new Set(starters)
  return {
    rosterId: m.roster_id,
    starters: starters.map(
      (id, i): LineupPlayer => (id === EMPTY_SLOT ? { playerId: null, points: 0 } : { playerId: id, points: m.starters_points?.[i] ?? pointsOf(id) }),
    ),
    bench: (m.players ?? []).filter((id) => !starting.has(id)).map((id) => ({ playerId: id, points: pointsOf(id) })),
  }
}

/**
 * Every team's lineup and roster for weeks 1..lastWeek. Teams with no game that week (a playoff
 * bye, or eliminated) are kept: their roster that week is part of the season's record too.
 */
export function normalizeLineups(year: string, matchups: readonly RawMatchup[][], lastWeek: number): SeasonLineups {
  const weeks: WeekLineups[] = []
  for (let week = 1; week <= lastWeek; week++) {
    const teams = (matchups[week] ?? []).filter((m) => m.players !== null).map(teamLineup)
    if (teams.length > 0) weeks.push({ week, teams: teams.sort((a, b) => a.rosterId - b.rosterId) })
  }
  return { schemaVersion: 1, year, weeks }
}
