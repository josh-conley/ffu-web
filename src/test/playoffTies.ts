import type { SeedingResult, SeedingTeam } from '@/selectors'

// Test data for the playoff tiebreak tests (the seeding and the popover alike).

const game = (winner: string, loser: string, w = 100, l = 90): SeedingResult => ({ memberIds: [winner, loser], winnerId: winner, scores: [w, l] })
const times = (n: number, result: SeedingResult): SeedingResult[] => Array.from({ length: n }, () => result)

// The third division winner protected from a division mate. Divisions: 1: W1, H. 2: W2. 3: J, M.
// W1 6-0, W2 5-1; J, M and H all 3-3. Field of 4, two byes, so J (division 3's winner) is in and
// there is one wild card.
//   Division 3's title: J beat M, so J wins it.
//   All three at once: M 2-1 (beat H twice, lost to J), J 1-1, H 1-2: M, J, H. But M is in J's
//   division, so J moves up above it: J, M, H. M takes the wild card.
export const protectedWinner = {
  teams: [
    { memberId: 'W1', divisionId: 1 },
    { memberId: 'H', divisionId: 1 },
    { memberId: 'W2', divisionId: 2 },
    { memberId: 'J', divisionId: 3 },
    { memberId: 'M', divisionId: 3 },
  ] satisfies SeedingTeam[],
  results: [
    ...times(6, game('W1', 'X')),
    ...times(5, game('W2', 'X')), game('X', 'W2'),
    game('J', 'M'), game('H', 'J'), ...times(2, game('J', 'X')), ...times(2, game('X', 'J')),
    game('M', 'H'), game('M', 'H'), game('M', 'X'), ...times(2, game('X', 'M')),
    ...times(2, game('H', 'X')), game('X', 'H'),
  ],
  field: { teams: 4, byes: 2, divisionWinnerSeeds: 2 },
}
