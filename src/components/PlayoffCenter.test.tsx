import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { fourTeamSeason, team } from '@/test/seasonFixture'
import { PlayoffCenter } from './PlayoffCenter'

// A finished 4-team season with real managers: Ham Steamers (JoshC94) won the final over TheMurdockle.
const season = fourTeamSeason({
  year: '2025',
  // Yensen (roster 3) traded its 2026 1st away; jvermeulen (roster 4) holds its own.
  tradedPicks: [{ season: '2026', round: 1, originalRosterId: 3, ownerRosterId: 1 }],
  teams: [
    team(1, 'joshc94', { teamName: 'Ham Steamers', record: { wins: 4, losses: 0, ties: 0 } }),
    team(2, 'themurdockle', { teamName: null }),
    team(3, 'yensen', { teamName: null }),
    team(4, 'jvermeulen', { teamName: null }),
  ],
})

describe('PlayoffCenter', () => {
  it('crowns the champion and draws each bracket, each final game opening its box score', () => {
    render(
      <MemoryRouter>
        <PlayoffCenter season={season} week={3} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: '2025 Playoffs' })).toBeInTheDocument()
    expect(screen.getByText('2025 Champion')).toBeInTheDocument()
    const bracket = screen.getByRole('region', { name: 'Championship bracket' })
    const final = within(bracket).getByRole('button', { name: /Championship: open box score/ })
    expect(within(final).getByText('Ham Steamers')).toBeInTheDocument()
    expect(within(final).getByLabelText('won')).toBeInTheDocument()
    expect(within(final).getByText('130.00')).toBeInTheDocument()
    // The losers bracket marks who holds its own next 1st (they gain from finishing low).
    const losers = screen.getByRole('region', { name: 'Consolation bracket' })
    expect(within(losers).getAllByText('Own 1st')).toHaveLength(1)
    expect(within(losers).getByText('Own 1st').closest('div')).toHaveTextContent('jvermeulen')
    expect(within(bracket).queryByText('Own 1st')).not.toBeInTheDocument()
  })
})
