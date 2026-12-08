import { render, screen, within } from '@testing-library/react'
import { playoffSeeding, type SeedingResult } from '@/selectors'
import { circularTie } from '@/test/playoffTies'
import { TiebreakDetail } from './TiebreakDetail'
import { chipLabel } from './tiebreakLabels'

// Unknown ids show as themselves, so the text reads with J, M, R, H.
const DIVISIONS = new Map([[1, 'Diamond'], [2, 'Platinum'], [3, 'Gold']])
const divisionName = (id: number | undefined) => (id === undefined ? undefined : DIVISIONS.get(id))
const rows = playoffSeeding(circularTie.teams, circularTie.results, circularTie.field)
const row = (id: string) => rows.find((r) => r.memberId === id)!

it('shows the division tiebreaker, then the whole tie, and why it went to points for', () => {
  render(<TiebreakDetail row={row('M')} year="2026" divisionName={divisionName} />)
  expect(screen.getByText('Why seed 6?')).toBeInTheDocument()
  expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual(['Gold tiebreaker', 'Wild-card and seeding tiebreaker'])

  const gold = screen.getByRole('region', { name: 'Gold tiebreaker' })
  expect(within(gold).getByText(/^Three Gold teams finished 3-3, ordered within Gold first/)).toBeInTheDocument()
  expect(within(gold).getAllByRole('row').slice(1).map((r) => r.textContent)).toEqual([
    expect.stringMatching(/^J2-0.*H2H$/),
    expect.stringMatching(/^M1-1.*H2H$/),
    expect.stringMatching(/^R0-2.*H2H$/),
  ])

  const seeding = screen.getByRole('region', { name: 'Wild-card and seeding tiebreaker' })
  expect(within(seeding).getByText(/^Four teams finished 3-3, compared all at once/)).toBeInTheDocument()
  expect(within(within(seeding).getByRole('table')).getAllByRole('row').slice(1).map((r) => r.textContent)).toEqual([
    expect.stringMatching(/^3JGold \(won\)3-0.*Div$/),
    expect.stringMatching(/^4RGold2-2.*PF$/),
    expect.stringMatching(/^5HDiamond2-3.*PF$/),
    expect.stringMatching(/^6MGold1-3.*PF$/),
  ])
  expect(within(seeding).getByText('R was ahead of M against the group, but M finished above R in Gold.')).toBeInTheDocument()
  expect(within(seeding).getByText('That is circular, so the whole group goes to points for.')).toBeInTheDocument()
  expect(within(seeding).getByText('J won Gold, so it stays above its division mates.')).toBeInTheDocument()
})

it('labels the chip with what placed the team', () => {
  expect(['J', 'R', 'H', 'M', 'W1'].map((id) => chipLabel(row(id)))).toEqual(['Div', 'PF', 'PF', 'PF', undefined])
})

it('shows a division tie once when it is exactly the seeding tie', () => {
  // A and B (division 1) are the only 2-2 teams: they split, A has more points. C and E win the
  // other divisions and the byes. The Diamond tie and the seeding tie are the same two teams.
  const g = (w: string, l: string, ws = 100): SeedingResult => ({ memberIds: [w, l], winnerId: w, scores: [ws, 90] })
  const teams = [
    { memberId: 'A', divisionId: 1 }, { memberId: 'B', divisionId: 1 },
    { memberId: 'C', divisionId: 2 }, { memberId: 'E', divisionId: 3 },
  ]
  const results = [
    g('C', 'X'), g('C', 'X'), g('C', 'X'), g('C', 'X'),
    g('E', 'X'), g('E', 'X'), g('E', 'X'), g('X', 'E'),
    g('A', 'B'), g('B', 'A'), g('A', 'X', 200), g('X', 'A'),
    g('B', 'X'), g('X', 'B'),
  ]
  const seeded = playoffSeeding(teams, results, { teams: 4, byes: 2, divisionWinnerSeeds: 2 })
  render(<TiebreakDetail row={seeded.find((r) => r.memberId === 'B')!} year="2026" divisionName={divisionName} />)
  expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual(['Diamond and seeding tiebreaker'])
  expect(screen.getByText(/^Two Diamond teams finished 2-2, and no one else did/)).toBeInTheDocument()
  expect(screen.getAllByRole('table')).toHaveLength(1)
})
