import { render, screen, within } from '@testing-library/react'
import type { SeedRow, SeedTie } from '@/selectors'
import { TiebreakDetail } from './TiebreakDetail'

// Unknown ids show as themselves, so the sentences read with A, B, C.
const rec = (wins: number, losses: number) => ({ wins, losses, ties: 0 })

const divisionTie: SeedTie = {
  context: 'divisionRivals',
  step: 'h2h',
  record: rec(7, 6),
  teams: [
    { memberId: 'A', headToHead: rec(1, 0), pointsFor: 1400 },
    { memberId: 'P', headToHead: rec(0, 1), pointsFor: 1500 },
  ],
}
const wildCardTie: SeedTie = {
  context: 'wildCard',
  step: 'h2h',
  record: rec(7, 6),
  teams: [
    { memberId: 'A', headToHead: rec(2, 0), pointsFor: 1402.1 },
    { memberId: 'B', headToHead: rec(1, 1), pointsFor: 1455 },
    { memberId: 'C', headToHead: rec(0, 2), pointsFor: 1390.4 },
  ],
}
const row = (tiebreaks: SeedTie[]): SeedRow => ({
  memberId: 'A', divisionId: 1, wins: 7, losses: 6, ties: 0, pointsFor: 1402.1, winPct: 7 / 13,
  seed: 6, divisionRank: 2, divisionWinner: false, guaranteedSpot: false, inPlayoffs: true, bye: false, tiebreaks,
})

it('leads with the verdict on the tie that set the seed, then a line per earlier tie', () => {
  render(<TiebreakDetail row={row([divisionTie, wildCardTie])} year="2026" divisionName="Diamond" />)
  expect(screen.getByText('Why seed 6?')).toBeInTheDocument()
  expect(
    screen.getByText('Level at 7-6 with B and C for the wild cards. Head to head decided it: A went 2-0 against them.'),
  ).toBeInTheDocument()
  expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(4)
  expect(screen.getByText('2nd in Diamond, level at 7-6 with P; head to head decided it (1-0).')).toBeInTheDocument()
})

it('names the draft slot when the draft decided', () => {
  const tie: SeedTie = {
    ...wildCardTie,
    step: 'draft',
    teams: [
      { memberId: 'A', headToHead: rec(1, 1), pointsFor: 1400, draftSlot: 9 },
      { memberId: 'B', headToHead: rec(1, 1), pointsFor: 1400, draftSlot: 3 },
    ],
  }
  render(<TiebreakDetail row={row([tie])} year="2026" />)
  expect(screen.getByText(/so the later first-round pick decided it \(A picked 9th\)\.$/)).toBeInTheDocument()
  expect(screen.getByRole('columnheader', { name: 'Pick' })).toBeInTheDocument()
})
