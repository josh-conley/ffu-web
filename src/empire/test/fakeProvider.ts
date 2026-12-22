import type { EmpireDataProvider } from '@/empire/data/provider'
import type { SeasonDrafts, SeasonLineups, SeasonTransactions } from '@/empire/data/types'
import { fourTeamSeason, team } from './seasonFixture'

// A provider over two small seasons, for page tests (vi.mock('@/empire/data') swaps it in). Managers are
// real config ids so names resolve: in 2025 JoshC94 beats TheMurdockle in the final; in 2026 a
// new manager (tboiz) has roster 4, and the season is in week 2.

const ids = ['joshc94', 'themurdockle', 'yensen', 'jvermeulen'] as const

const y2025 = fourTeamSeason({
  year: '2025',
  teams: fourTeamSeason().teams.map((t, i) => ({ ...t, managerId: ids[i]!, teamName: i === 0 ? 'Ham Steamers' : null })),
})

const y2026 = fourTeamSeason({
  year: '2026',
  status: 'in_season',
  lastFinalWeek: 1,
  currentWeek: 2,
  teams: [...y2025.teams.slice(0, 3), team(4, 'tboiz', { teamName: 'Lombard Gremlins' })],
  games: y2025.games.filter((g) => g.week <= 2),
  brackets: { winners: [], consolation: [] },
})

const lineups = (year: string): SeasonLineups => ({
  schemaVersion: 1,
  year,
  weeks: [1, 2, 3].map((week) => ({
    week,
    teams: [1, 2, 3, 4].map((rosterId) => ({ rosterId, starters: [{ playerId: `${rosterId}01`, points: 20 }, { playerId: null, points: 0 }, { playerId: `${rosterId}02`, points: 10 }], bench: [{ playerId: `${rosterId}03`, points: 3 }] })),
  })),
})

const drafts = (year: string): SeasonDrafts => ({
  schemaVersion: 1,
  year,
  drafts: [
    {
      id: `d${year}`,
      year,
      kind: 'rookie',
      format: 'linear',
      rounds: 1,
      startTime: Date.UTC(Number(year), 4, 1),
      complete: true,
      teams: [1, 2, 3, 4].map((rosterId) => ({ rosterId, managerId: ids[rosterId - 1]! })),
      picks: [
        { overall: 1, round: 1, pickInRound: 1, rosterId: 1, originalRosterId: 3, player: { id: '901', name: 'Rookie Runner', position: 'RB', nflTeam: 'CHI' } },
        { overall: 2, round: 1, pickInRound: 2, rosterId: 2, originalRosterId: 2, player: { id: '902', name: 'Rookie Receiver', position: 'WR', nflTeam: null } },
      ],
    },
  ],
})

const transactions = (year: string): SeasonTransactions => ({
  schemaVersion: 1,
  year,
  transactions: [
    { id: 't2', type: 'trade', week: 3, created: Date.UTC(Number(year), 9, 2), rosterIds: [1, 2], players: [{ playerId: '101', from: 1, to: 2 }], picks: [{ season: '2027', round: 1, originalRosterId: 2, from: 2, to: 1 }, { season: '2025', round: 1, originalRosterId: 3, from: 2, to: 1 }], faab: [], waiverBid: null },
    { id: 't1', type: 'waiver', week: 2, created: Date.UTC(Number(year), 8, 20), rosterIds: [3], players: [{ playerId: '301', from: null, to: 3 }, { playerId: '302', from: 3, to: null }], picks: [], faab: [], waiverBid: 12 },
  ],
})

const names = Object.fromEntries(
  ['101', '102', '103', '201', '202', '203', '301', '302', '303', '401', '402', '403'].map((id) => [id, { name: `Player ${id.split('').reverse().join('')}`, position: 'WR', team: null }]),
)

export const fakeProvider: EmpireDataProvider = {
  getSeasons: async () => [
    { year: '2025', status: 'complete' },
    { year: '2026', status: 'in_season' },
  ],
  getSeason: async (year) => (year === '2025' ? y2025 : y2026),
  getLineups: async (year) => lineups(year),
  getDrafts: async (year) => drafts(year),
  getTransactions: async (year) => transactions(year),
  getPlayers: async () => names,
  getSecondChanceDrafts: async () => [
    {
      year: '2025',
      appliedOn: '2025-03-31',
      teams: [1, 4],
      rounds: 2,
      selections: [
        { round: 1, rosterId: 1, kind: 'player', name: 'Pooled Star', position: 'WR', playerId: '501', pick: null },
        { round: 1, rosterId: 4, kind: 'pick', name: '2025 1.01 / Yensen', position: null, playerId: null, pick: { season: '2025', round: 1, pickInRound: 1, originalRosterId: 3 } },
        { round: 2, rosterId: 1, kind: 'player', name: 'Pooled Back', position: 'RB', playerId: '502', pick: null },
      ],
    },
  ],
}
