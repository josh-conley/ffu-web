import type { BracketMatch, Game, SeasonData, SeasonTeam } from '@/empire/data/types'

// Domain-level seasons for selector and component tests, built up from just the parts a test
// cares about.

export function team(rosterId: number, managerId: string | null, overrides: Partial<SeasonTeam> = {}): SeasonTeam {
  return {
    rosterId,
    managerId,
    managerSource: managerId ? 'owner' : 'vacant',
    ownerName: null,
    teamName: `Team ${rosterId}`,
    division: null,
    record: { wins: 0, losses: 0, ties: 0 },
    pointsFor: 0,
    pointsAgainst: 0,
    ...overrides,
  }
}

export function game(week: number, a: [number, number], b: [number, number], overrides: Partial<Game> = {}): Game {
  return { week, kind: 'regular', bracket: null, sides: [{ rosterId: a[0], points: a[1] }, { rosterId: b[0], points: b[1] }], ...overrides }
}

/** A decided bracket match. */
export function decided(round: number, match: number, winner: number, loser: number, place: number | null = null): BracketMatch {
  return { round, match, rosterIds: [winner, loser], sources: [null, null], winner, loser, place }
}

export function season(overrides: Partial<SeasonData> = {}): SeasonData {
  return {
    schemaVersion: 1,
    year: '2024',
    status: 'complete',
    regularSeasonWeeks: 2,
    playoffWeeks: [3],
    lastFinalWeek: 3,
    currentWeek: null,
    medianGame: true,
    divisions: [],
    starterSlots: ['QB', 'RB', 'FLEX'],
    teams: [team(1, 'a'), team(2, 'b'), team(3, 'c'), team(4, 'd')],
    games: [],
    brackets: { winners: [], consolation: [] },
    tradedPicks: [],
    ...overrides,
  }
}

/**
 * A finished 4-team season (records include the median game). Week 1: 1 beat 2, 3 beat 4. Week 2: 1 beat 3, 2 beat 4. Week 3: 1 won
 * the final over 2; 4 won the consolation final over 3.
 */
export function fourTeamSeason(overrides: Partial<SeasonData> = {}): SeasonData {
  return season({
    teams: [
      team(1, 'a', { record: { wins: 4, losses: 0, ties: 0 }, pointsFor: 230 }),
      team(2, 'b', { record: { wins: 3, losses: 1, ties: 0 }, pointsFor: 205 }),
      team(3, 'c', { record: { wins: 1, losses: 3, ties: 0 }, pointsFor: 185 }),
      team(4, 'd', { record: { wins: 0, losses: 4, ties: 0 }, pointsFor: 150 }),
    ],
    games: [
      game(1, [1, 120], [2, 100]),
      game(1, [3, 90], [4, 80]),
      game(2, [1, 110], [3, 95]),
      game(2, [2, 105], [4, 70]),
      game(3, [1, 130], [2, 125], { kind: 'playoff', bracket: { round: 1, match: 1, place: 1 } }),
      game(3, [3, 60], [4, 65], { kind: 'consolation', bracket: { round: 1, match: 1, place: 1 } }),
    ],
    brackets: { winners: [decided(1, 1, 1, 2, 1)], consolation: [decided(1, 1, 4, 3, 1)] },
    ...overrides,
  })
}
