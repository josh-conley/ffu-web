import type { SeedingResult, SeedingTeam } from '@/selectors'

// Test data for the playoff tiebreak tests (selectors and the popover alike).

const game = (winner: string, loser: string, w = 100, l = 90): SeedingResult => ({ memberIds: [winner, loser], winnerId: winner, scores: [w, l] })
const times = (n: number, result: SeedingResult): SeedingResult[] => Array.from({ length: n }, () => result)

// A four-way tie settled in three steps, as in the 2026 Premier question that prompted this: three
// of the four share a division. Division 1: W1, H. Division 2: W2. Division 3: J, M, R.
// W1 6-0, W2 5-1; J, M, R and H all 3-3. Field of 4, two byes, so one wild card.
export const fourWay = {
  teams: [
    { memberId: 'W1', divisionId: 1 },
    { memberId: 'H', divisionId: 1 },
    { memberId: 'W2', divisionId: 2 },
    { memberId: 'J', divisionId: 3 },
    { memberId: 'M', divisionId: 3 },
    { memberId: 'R', divisionId: 3 },
  ] satisfies SeedingTeam[],
  // Division 3 title: J beat M and R, M beat R (J 2-0, M 1-1, R 0-2). The wild card: H beat M.
  // The seeding: J beat H.
  results: [
    ...times(6, game('W1', 'X')),
    ...times(5, game('W2', 'X')), game('X', 'W2'),
    game('J', 'M'), game('J', 'R'), game('M', 'R'), game('H', 'M'), game('J', 'H'),
    ...times(3, game('X', 'J')),
    ...times(2, game('M', 'X')), game('X', 'M'),
    ...times(3, game('R', 'X')), game('X', 'R'),
    ...times(2, game('H', 'X')), ...times(2, game('X', 'H')),
  ],
  field: { teams: 4, byes: 2, divisionWinnerSeeds: 2 },
}
