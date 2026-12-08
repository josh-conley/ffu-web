import { render, screen, within } from '@testing-library/react'
import { playoffSeeding, type TieStep } from '@/selectors'
import { fourWay } from '@/test/playoffTies'
import { TiebreakDetail } from './TiebreakDetail'
import { stepHow } from './tieStory'

// Unknown ids show as themselves, so the text reads with J, H, M, R.
const DIVISIONS = new Map([[1, 'Diamond'], [2, 'Platinum'], [3, 'Gold']])
const divisionName = (id: number | undefined) => (id === undefined ? undefined : DIVISIONS.get(id))

it('shows the whole tie and every step that ordered it', () => {
  const rows = playoffSeeding(fourWay.teams, fourWay.results, fourWay.field)
  render(<TiebreakDetail row={rows.find((r) => r.memberId === 'M')!} year="2026" divisionName={divisionName} />)
  expect(screen.getByText('Why seed 5?')).toBeInTheDocument()
  expect(screen.getByText(/^Four teams finished 3-3\./)).toBeInTheDocument()
  const table = screen.getByRole('table')
  expect(within(table).getAllByRole('row').slice(1).map((r) => r.textContent)).toEqual([
    expect.stringMatching(/^3J\s*Gold \(won\)3-0/),
    expect.stringMatching(/^4HDiamond1-1/),
    expect.stringMatching(/^5MGold1-2/),
    expect.stringMatching(/^6RGold0-2/),
  ])
  const steps = screen.getAllByRole('listitem').map((li) => li.textContent)
  expect(steps).toEqual([
    '1.Gold title: J, M and R. Head to head: J 2-0, M 1-1, R 0-2.',
    '2.Wild card 1: H v M. Head to head: H 1-0, M 0-1.',
    '3.Seed 3: J v H. Head to head: J 1-0, H 0-1.',
  ])
})

it('says which tiebreak settled teams level on head to head', () => {
  const step: TieStep = {
    stage: { kind: 'wildCard', n: 2 },
    level: ['A', 'B', 'C'],
    carried: false,
    tie: {
      step: 'h2h',
      record: { wins: 7, losses: 7, ties: 0 },
      teams: [
        { memberId: 'A', step: 'h2h', headToHead: { wins: 2, losses: 0, ties: 0 }, pointsFor: 1400 },
        { memberId: 'B', step: 'points', headToHead: { wins: 1, losses: 1, ties: 0 }, pointsFor: 1500 },
        { memberId: 'C', step: 'points', headToHead: { wins: 1, losses: 1, ties: 0 }, pointsFor: 1300.5 },
      ],
    },
  }
  expect(stepHow(step, [step], (id) => id)).toBe(
    'Head to head: A 2-0, B 1-1, C 1-1. B and C level on it, so points for ordered them (B 1,500.00; C 1,300.50).',
  )
  expect(stepHow({ ...step, carried: true }, [step, { ...step, carried: true }], (id) => id)).toBe('Still level from step 1, so that order holds.')
})
