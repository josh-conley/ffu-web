import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import EmpireApp from '@/empire/EmpireApp'
import { empirePath } from '@/empire/paths'

// The factory is hoisted above the imports, so it loads the fake itself.
vi.mock('@/empire/data', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/empire/data')>()),
  provider: (await import('@/empire/test/fakeProvider')).fakeProvider,
}))

/** The section as ffu-web mounts it, at a path within it (`/matchups` → /empire/matchups). */
function at(path: string) {
  return render(
    <MemoryRouter initialEntries={[empirePath(path)]}>
      <Routes>
        <Route path="/empire/*" element={<EmpireApp />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Home', () => {
  it("shows the latest season's week, its standings and the champions", async () => {
    at('/')
    expect(await screen.findByRole('heading', { name: '2026 · Week 2' })).toBeInTheDocument()
    expect(screen.getAllByText('In progress').length).toBeGreaterThan(0)
    const champions = await screen.findByRole('heading', { name: 'Champions' })
    const list = within(champions.closest('section')!).getByRole('list')
    expect(within(list).getByText('2025')).toBeInTheDocument()
    expect(within(list).getByText('Ham Steamers')).toBeInTheDocument()
    expect(within(list).getByRole('link', { name: '(JoshC94)' })).toBeInTheDocument()
    expect(within(list).getByText('def. TheMurdockle')).toBeInTheDocument()
  })
})

describe('Matchups', () => {
  it("shows a week's games, labels bracket games, and opens a box score", async () => {
    at('/matchups?year=2025&week=3')
    // On the cards.
    const final = await screen.findByRole('button', { name: /Ham Steamers vs TheMurdockle/ })
    expect(within(final).getByText('Championship')).toBeInTheDocument()
    expect(screen.getAllByText('3rd place').length).toBeGreaterThan(0)
    await userEvent.click(screen.getByRole('button', { name: /Ham Steamers vs TheMurdockle/ }))
    const dialog = await screen.findByRole('dialog', { name: /Box score/ })
    expect(await within(dialog).findByText('Player 101')).toBeInTheDocument()
    expect(within(dialog).getAllByText('Empty')).toHaveLength(2)
  })

  it("shows the week's median and each team's median-game result", async () => {
    at('/matchups?year=2025&week=1')
    expect(await screen.findByText('95.00')).toBeInTheDocument()
    // Week 1: 120 and 100 beat the 95 median; 90 and 80 didn't.
    const card = screen.getByRole('button', { name: /Ham Steamers vs TheMurdockle/ })
    expect(within(card).getAllByText('MED W')).toHaveLength(2)
    expect(within(screen.getByRole('button', { name: /Yensen vs jvermeulen/ })).getAllByText('MED L')).toHaveLength(2)
  })

  it('has no median results in the playoffs', async () => {
    at('/matchups?year=2025&week=3')
    expect((await screen.findAllByText('Championship')).length).toBeGreaterThan(0)
    expect(screen.queryByText(/MED/)).not.toBeInTheDocument()
  })

  it("lists a playoff week's games only, as ffu-web does: the brackets live on Home and Standings", async () => {
    at('/matchups?year=2025&week=3')
    expect((await screen.findAllByText('Championship')).length).toBeGreaterThan(0)
    expect(screen.queryByRole('region', { name: 'Playoffs' })).not.toBeInTheDocument()
    expect(screen.queryByText(/Byes this week|Not playing/)).not.toBeInTheDocument()
  })
})

describe('Standings', () => {
  it('orders a complete season by finish, with the median split', async () => {
    at('/standings?year=2025')
    const table = await screen.findByRole('table')
    const rows = within(table).getAllByRole('row').slice(1)
    expect(within(rows[0]!).getByText('Champion')).toBeInTheDocument()
    expect(within(table).getByRole('columnheader', { name: 'Median' })).toBeInTheDocument()
    // Teams go by their team name, their manager's username beside it.
    expect(within(rows[0]!).getByText('Ham Steamers')).toBeInTheDocument()
    expect(within(rows[0]!).getByRole('link', { name: '(JoshC94)' })).toBeInTheDocument()
    // A team with no name already shows the username, so it isn't repeated.
    expect(within(rows[1]!).getAllByText(/TheMurdockle/)).toHaveLength(1)
    expect(screen.getByRole('region', { name: 'Playoffs' })).toBeInTheDocument()
  })
})

describe('Drafts', () => {
  it('shows a board by default, and spotlights a team on click', async () => {
    at('/drafts?year=2025')
    const pick = await screen.findByRole('button', { name: /1\.01.*R\. Runner.*Traded pick, made by.*Ham Steamers/ })
    // Due to roster 3 (Yensen), made by Ham Steamers: it sits in Yensen's column, marked traded.
    expect(within(pick).getByLabelText(/Traded pick/)).toBeInTheDocument()
    await userEvent.click(pick)
    expect(pick).toHaveAttribute('aria-pressed', 'true')
    // Ham Steamers' column header lights up with it.
    expect(within(screen.getByRole('columnheader', { name: /Ham Steamers/ })).getByRole('button')).toHaveAttribute('aria-pressed', 'true')
  })

  it("shows the season's second-chance draft, by round", async () => {
    at('/drafts?year=2025')
    await userEvent.click(await screen.findByRole('button', { name: 'Second-chance draft' }))
    // The same nameplates as a Sleeper draft's board, tagged by round (the order within one isn't known).
    const star = await screen.findByRole('button', { name: /Rd 1.*P\. Star/ })
    // A pool pick: a clean name, whose it was (from the sheet), and what it became (from the 2025 draft).
    const pick = screen.getByRole('button', { name: /Rd 1.*PICK.*2025 1\.01/ })
    expect(within(pick).getByText('Yensen')).toBeInTheDocument()
    expect(await within(pick).findByText('→ R. Runner')).toBeInTheDocument()
    await userEvent.click(star)
    expect(star).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(/Redrafted in Google Sheets, applied Mar 31, 2025/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'List' }))
    expect(within(screen.getByRole('table')).getByText('Pooled Back')).toBeInTheDocument()
    expect(await within(screen.getByRole('table')).findByText(/→ 1\.01 Rookie Runner/)).toBeInTheDocument()
  })

  it('switches to the list, with traded picks marked', async () => {
    at('/drafts?year=2025')
    await userEvent.click(await screen.findByRole('button', { name: 'List' }))
    expect(await screen.findByText('Rookie Runner')).toBeInTheDocument()
    expect(screen.getByText('via Yensen')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'List' })).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('Members', () => {
  it('shows a card per franchise, and opens a manager', async () => {
    at('/members')
    const ham = await screen.findByRole('article', { name: 'Ham Steamers' })
    expect(within(ham).getByText('JoshC94')).toBeInTheDocument()
    expect(within(ham).getByText('Now')).toBeInTheDocument()
    expect(within(ham).getByText(/Champion 2025/)).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(4)
    await userEvent.click(within(ham).getByRole('link', { name: 'Josh' }))
    expect(await screen.findByRole('heading', { name: 'Josh', level: 1 })).toBeInTheDocument()
    expect(screen.getByText(/JoshC94 on Sleeper/)).toBeInTheDocument()
  })

  it('names a franchise\'s former managers and names', async () => {
    at('/members')
    const gremlins = await screen.findByRole('article', { name: 'Lombard Gremlins' })
    // Roster 4: jvermeulen ran it in 2025, Tyler S. (tboiz) now.
    expect(within(gremlins).getByRole('link', { name: 'Jake' })).toBeInTheDocument()
    expect(within(gremlins).getByRole('link', { name: 'Tyler S.' })).toBeInTheDocument()
  })

  it('says so for a manager who does not exist', async () => {
    at('/members/nobody')
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })
})

describe('Transactions', () => {
  it('describes trades and waiver claims', async () => {
    at('/transactions?year=2025')
    // Wait on the log itself: "Trade" is also an option in the type filter, which renders first.
    expect(await screen.findByText('2027 1st round')).toBeInTheDocument()
    // A pick from a draft already held shows what it became; one from a future draft doesn't.
    expect(await screen.findByText('Rookie Runner')).toBeInTheDocument()
    expect(screen.getByText('1.01')).toBeInTheDocument()
    expect(screen.getByText("(Yensen's)")).toBeInTheDocument()
    // The waiver claim: what was added and dropped, and the winning bid.
    expect(screen.getByText('$12 bid')).toBeInTheDocument()
    expect(screen.getByLabelText('added')).toBeInTheDocument()
    expect(screen.getByLabelText('dropped')).toBeInTheDocument()
  })
})

describe('manager hover card', () => {
  it("shows who a team's manager is on hover, and their team names over time", async () => {
    at('/standings?year=2025')
    // In the table and again in the bracket; the table's is first.
    const [user] = await screen.findAllByRole('link', { name: '(JoshC94)' })
    if (!user) throw new Error('no username link')
    await userEvent.hover(user)
    const card = await screen.findByRole('tooltip')
    expect(user).toHaveAttribute('aria-describedby', card.id)
    expect(within(card).getByText('Josh')).toBeInTheDocument()
    expect(await within(card).findByText(/2025–26 · 2 seasons · current member/)).toBeInTheDocument()
    // Its team names, and (here the same) the team it ran, by what it's called now.
    expect(within(card).getByText('Team names')).toBeInTheDocument()
    expect(within(card).getAllByText('Ham Steamers').length).toBeGreaterThan(0)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })
})
