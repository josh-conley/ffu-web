import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { fourTeamSeason, game, team } from '@/empire/test/seasonFixture'
import { PlayoffCenter } from './PlayoffCenter'

// Who defends the title is read from the previous season (its own hook, tested via the selector);
// here each test sets it.
const reigning = vi.hoisted(() => ({ roster: null as number | null }))
vi.mock('@/empire/hooks/useReigningChampion', () => ({ useReigningChampion: () => reigning.roster }))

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

const show = () =>
  render(
    <MemoryRouter>
      <PlayoffCenter season={season} week={3} />
    </MemoryRouter>,
  )

describe('PlayoffCenter', () => {
  beforeEach(() => {
    reigning.roster = null
  })

  it('crowns the champion and draws each bracket, each final game opening its box score', () => {
    render(
      <MemoryRouter>
        <PlayoffCenter season={season} week={3} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: '2025 Playoffs' })).toBeInTheDocument()
    expect(screen.getByText('2025 Champion')).toBeInTheDocument()
    const bracket = screen.getByRole('region', { name: 'Playoffs' })
    const final = within(bracket).getByRole('button', { name: /Championship: open box score/ })
    expect(within(final).getByText('Ham Steamers')).toBeInTheDocument()
    expect(within(final).getByLabelText('won')).toBeInTheDocument()
    expect(within(final).getByText('130.00')).toBeInTheDocument()
    // The losers bracket marks who holds its own next 1st (they gain from finishing low).
    const losers = screen.getByRole('region', { name: 'Consolation' })
    expect(within(losers).getAllByText('Own 1st')).toHaveLength(1)
    expect(within(losers).getByText('Own 1st').closest('div')).toHaveTextContent('jvermeulen')
    expect(within(bracket).queryByText('Own 1st')).not.toBeInTheDocument()
  })

  it("crowns the defending champion in the bracket, and says a repeat ends the league", () => {
    reigning.roster = 1
    show()
    expect(screen.getByText('Back-to-back')).toBeInTheDocument()
    expect(screen.getByText('Won 2024 and 2025: that ends the league.')).toBeInTheDocument()
    const final = within(screen.getByRole('region', { name: 'Playoffs' })).getByRole('button', { name: /Championship/ })
    expect(within(final).getByText(/Defending champion \(won 2024\)/)).toBeInTheDocument()
  })

  it('says the league goes on once the defending champion is out', () => {
    reigning.roster = 2
    show()
    expect(screen.getByText(/the 2024 champion, is out: no back-to-back/)).toBeInTheDocument()
    expect(screen.queryByText('Back-to-back')).not.toBeInTheDocument()
  })

  it('shows no callout without a defending champion', () => {
    show()
    expect(screen.queryByText(/Defending champion|Back-to-back|no back-to-back/)).not.toBeInTheDocument()
  })

  it("opens a game's box score before kickoff, once Sleeper has paired the teams", async () => {
    // Week 3, the final, is this week and not started: Sleeper has the game (0-0), no result yet.
    const upcoming = {
      ...season,
      status: 'post_season' as const,
      lastFinalWeek: 2,
      currentWeek: 3,
      games: [...season.games.filter((g) => g.week < 3), game(3, [1, 0], [2, 0], { kind: 'playoff', bracket: { round: 1, match: 1, place: 1 } })],
      brackets: { winners: [{ ...season.brackets.winners[0]!, winner: null, loser: null }], consolation: [] },
    }
    render(
      <MemoryRouter>
        <PlayoffCenter season={upcoming} week={3} />
      </MemoryRouter>,
    )
    await userEvent.click(screen.getByRole('button', { name: /Championship: open box score/ }))
    expect(await screen.findByRole('dialog', { name: /Box score/ })).toBeInTheDocument()
  })
})
