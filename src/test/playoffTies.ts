import type { SeedingResult, SeedingTeam } from '@/selectors'

// Test data for the playoff tiebreak tests (the seeding and the popover alike).

const game = (winner: string, loser: string, w = 100, l = 90): SeedingResult => ({ memberIds: [winner, loser], winnerId: winner, scores: [w, l] })
const times = (n: number, result: SeedingResult): SeedingResult[] => Array.from({ length: n }, () => result)

// A circular four-way tie, like the 2026 Premier one. Divisions: 1: W1, H. 2: W2. 3: J, M, R.
// W1 6-0, W2 5-1; J, M, R and H all 3-3. Field of 4, two byes, so J (division 3's winner) is in
// and there is one wild card.
//   Division 3 on its own: J beat M and R, M beat R, so J, M, R.
//   All four at once: J 3-0, R 2-2, H 2-3, M 1-3, so J, R, H, M: R ahead of M, but M finished
//   above R in division 3. Circular, so the whole group goes to points for: R 670, H 620, M 590,
//   J 570. J won division 3, so it stays above M and R: J, R, H, M. R takes the wild card.
export const circularTie = {
  teams: [
    { memberId: 'W1', divisionId: 1 },
    { memberId: 'H', divisionId: 1 },
    { memberId: 'W2', divisionId: 2 },
    { memberId: 'J', divisionId: 3 },
    { memberId: 'M', divisionId: 3 },
    { memberId: 'R', divisionId: 3 },
  ] satisfies SeedingTeam[],
  results: [
    ...times(6, game('W1', 'X')),
    ...times(5, game('W2', 'X')), game('X', 'W2'),
    game('J', 'M'), game('J', 'R'), game('J', 'H'), ...times(3, game('X', 'J')),
    game('M', 'R'), game('H', 'M'), game('H', 'M'), ...times(2, game('M', 'X', 110)),
    game('R', 'H'), game('R', 'H'), game('R', 'X', 200), game('X', 'R'),
    game('H', 'X', 150),
  ],
  field: { teams: 4, byes: 2, divisionWinnerSeeds: 2 },
}
