import type { RawBracketMatch, RawLeague, RawMatchup, RawRoster, RawSeason, RawTransaction } from '@/empire/data/sleeper/raw'

// Small, readable Sleeper responses for the normalizer tests: a 4-team league with two
// regular-season weeks and a one-round playoff (week 3: a final and a consolation game).

export function rawLeague(overrides: Partial<RawLeague> = {}, settings: Partial<RawLeague['settings']> = {}): RawLeague {
  return {
    league_id: 'L1',
    season: '2024',
    status: 'complete',
    previous_league_id: '0',
    roster_positions: ['QB', 'RB', 'FLEX', 'BN', 'BN', 'TAXI'],
    settings: { playoff_week_start: 3, playoff_teams: 2, league_average_match: 1, divisions: 2, leg: 3, last_scored_leg: 3, ...settings },
    metadata: { division_1: 'North' },
    ...overrides,
  }
}

export function rawRoster(rosterId: number, owner: string | null, wins = 0, losses = 0): RawRoster {
  return { roster_id: rosterId, owner_id: owner, settings: { wins, losses, ties: 0, fpts: 200, fpts_decimal: 50, fpts_against: 190, fpts_against_decimal: 5, division: rosterId <= 2 ? 1 : 2 } }
}

export function matchup(rosterId: number, matchupId: number | null, points: number, extra: Partial<RawMatchup> = {}): RawMatchup {
  return { roster_id: rosterId, matchup_id: matchupId, points, starters: [], players: [], ...extra }
}

export function bracketMatch(m: number, r: number, t1: number | null, t2: number | null, w: number | null, p: number | null = null): RawBracketMatch {
  return { m, r, t1, t2, w, l: w === null ? null : w === t1 ? t2 : t1, p }
}

export function rawTransaction(overrides: Partial<RawTransaction>): RawTransaction {
  return { transaction_id: 'T1', type: 'free_agent', status: 'complete', leg: 1, created: 1000, creator: 'u1', roster_ids: [1], adds: null, drops: null, ...overrides }
}

/** The 4-team league: 1 and 2 meet in the final, 3 and 4 in the consolation game. */
export function rawSeason(overrides: Partial<RawSeason> = {}): RawSeason {
  return {
    league: rawLeague(),
    users: [
      { user_id: 'u1', display_name: 'One', metadata: { team_name: 'Team One ' } },
      { user_id: 'u2', display_name: 'Two', metadata: {} },
      { user_id: 'u3', display_name: 'Three' },
      { user_id: 'u4', display_name: 'Four' },
    ],
    rosters: [rawRoster(2, 'u2', 3, 1), rawRoster(1, 'u1', 4, 0), rawRoster(3, 'u3', 1, 3), rawRoster(4, 'u4', 0, 4)],
    matchups: [
      [],
      [matchup(1, 1, 120), matchup(2, 1, 100), matchup(3, 2, 90), matchup(4, 2, 80)],
      [matchup(1, 1, 110), matchup(3, 1, 95), matchup(2, 2, 105), matchup(4, 2, 70)],
      [matchup(1, 1, 130), matchup(2, 1, 125), matchup(3, 2, 60), matchup(4, 2, 65)],
    ],
    winners: [bracketMatch(1, 1, 1, 2, 1, 1)],
    losers: [bracketMatch(1, 1, 3, 4, 4, 1)],
    tradedPicks: [],
    transactions: [],
    draftPicks: [],
    nflWeek: null,
    ...overrides,
  }
}

/** Resolves u1..u4 to m1..m4; anyone else is unregistered. */
export const resolveTest = (sleeperUserId: string) => (/^u[1-4]$/.test(sleeperUserId) ? `m${sleeperUserId.slice(1)}` : undefined)
