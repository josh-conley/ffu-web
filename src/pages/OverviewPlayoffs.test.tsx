import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { Tier } from '@/config'
import { getMember, LIVE_LEAGUE_IDS } from '@/config'
import { Overview } from './Overview'

// The home page once Sleeper is past the regular season: the playoff seeds and brackets, from the
// real 2026 season files (complete through week 14) and the seeding the Playoff Machine uses.
// 2026 Premier seeds: 1 Johnkshire Cats, 2 Shton's Strikers, 3 The Stallions, 4 Frank's Little
// Beauties, 5 Team Jacamart, 6 Raging Rhinos … 11 Circle City Phantoms, 12 The Tooth Tuggers.

const modules = import.meta.glob('../../public/data/**/*.json', { eager: true, import: 'default' })
const FILES: Record<string, unknown> = {}
for (const [path, mod] of Object.entries(modules)) FILES[path.replace('../../public', '')] = mod

const ok = (body: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => body } as Response)
const notFound = () => Promise.resolve({ ok: false, status: 404, json: async () => ({}) } as Response)

const [year, ids] = Object.entries(LIVE_LEAGUE_IDS).at(-1) as [string, Record<Tier, string>]

// Premier's real rosters (roster id = seed, for the test's convenience), owners from members.ts.
const PREMIER = ['ffu-030', 'ffu-044', 'ffu-001', 'ffu-008', 'ffu-041', 'ffu-026', 'ffu-023', 'ffu-037', 'ffu-029', 'ffu-009', 'ffu-043', 'ffu-020']
const rosters = PREMIER.map((ffuId, i) => ({ roster_id: i + 1, owner_id: getMember(ffuId)!.platformIds.sleeper![0] }))

/** Sleeper in playoff week `week`, Premier's week-15 points as given (by seed). */
function stubSleeper(week: number, week15: Record<number, number>) {
  vi.stubGlobal('fetch', (requested: string) => {
    const url = requested.split('?')[0] ?? requested
    if (url.includes('/state/nfl')) return ok({ week, season_type: 'regular', season: year, season_start_date: '2026-09-09' })
    if (url.includes(`${ids.PREMIER}/rosters`)) return ok(rosters)
    if (url.includes(`${ids.PREMIER}/matchups/15`)) return ok(Object.entries(week15).map(([seed, points]) => ({ roster_id: Number(seed), matchup_id: null, points })))
    if (url.includes('/rosters') || url.includes('/matchups/')) return ok([])
    return FILES[url] === undefined ? notFound() : ok(FILES[url])
  })
}

afterEach(() => vi.unstubAllGlobals())

const renderHome = () =>
  render(
    <MemoryRouter>
      <Overview />
    </MemoryRouter>,
  )

it('leads with the brackets, byes marked, and the standings a tab away', async () => {
  stubSleeper(15, {})
  renderHome()

  const playoffs = await screen.findByRole('region', { name: 'Premier Playoffs' })
  expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Playoffs', 'Standings', 'Premier', 'Masters', 'National'])
  expect(screen.getByRole('tab', { name: 'Playoffs' })).toHaveAttribute('aria-selected', 'true')
  expect(screen.getByRole('tab', { name: 'Premier' })).toHaveAttribute('aria-selected', 'true')
  expect(within(playoffs).getByText('Lowest seed left')).toBeInTheDocument()
  expect(within(playoffs).getByText('Byes').nextElementSibling).toHaveTextContent(/Johnkshire Cats.*Shton's Strikers/)
  const toilet = screen.getByRole('region', { name: 'Premier Toilet Bowl' })
  expect(within(toilet).getByText('Byes').nextElementSibling).toHaveTextContent(/Circle City Phantoms.*The Tooth Tuggers/)
  // The relegation places: Premier has a league below it, so its Last Place and 9th Place games say so.
  expect(within(toilet).getAllByText('Loser is relegated')).toHaveLength(1)
  expect(within(toilet).getByText('Both relegated')).toBeInTheDocument()
  // Week 15 is the one being played, so its games open the lineups.
  expect(within(playoffs).getByRole('button', { name: /^Quarterfinal: The Stallions v Raging Rhinos/ })).toBeInTheDocument()
  expect(within(toilet).getByRole('button', { name: /^Quarterfinal: The Minutemen v Fort Wayne Banana Bread/ })).toBeInTheDocument()

  fireEvent.click(screen.getByRole('tab', { name: 'Standings' }))
  const table = await screen.findByRole('table', { name: /^Premier playoff seeds/ })
  expect(screen.queryByRole('table', { name: /^Masters playoff seeds/ })).not.toBeInTheDocument()
  const rows = within(table).getAllByRole('row').slice(1)
  expect(rows).toHaveLength(12)
  expect(rows[0]).toHaveTextContent('Johnkshire Cats')
  expect(rows[0]).toHaveTextContent('Bye')
  expect(rows[11]).toHaveTextContent('The Tooth Tuggers')
  expect(rows[11]).toHaveTextContent('Bye')

  // One league at a time: the league tabs swap Premier's seeds for Masters'.
  fireEvent.click(screen.getByRole('tab', { name: 'Masters' }))
  expect(await screen.findByRole('table', { name: /^Masters playoff seeds/ })).toBeInTheDocument()
  expect(screen.queryByRole('table', { name: /^Premier playoff seeds/ })).not.toBeInTheDocument()
})

it('says which games move teams between leagues: up from Masters and National, down from Premier and Masters', async () => {
  stubSleeper(15, {})
  renderHome()

  // Premier: nothing above it, so its playoffs promote nobody; its toilet bowl relegates.
  const premier = await screen.findByRole('region', { name: 'Premier Playoffs' })
  expect(within(premier).queryByText(/promoted/)).not.toBeInTheDocument()
  expect(within(screen.getByRole('region', { name: 'Premier Toilet Bowl' })).getByText('Both relegated')).toBeInTheDocument()

  // Masters: both.
  fireEvent.click(screen.getByRole('tab', { name: 'Masters' }))
  const masters = await screen.findByRole('region', { name: 'Masters Playoffs' })
  expect(within(masters).getByText('Both promoted')).toBeInTheDocument()
  expect(within(masters).getByText('Winner is promoted')).toBeInTheDocument()
  expect(within(screen.getByRole('region', { name: 'Masters Toilet Bowl' })).getAllByText('Loser is relegated')).toHaveLength(1)

  // National: nothing below it, so its toilet bowl relegates nobody.
  fireEvent.click(screen.getByRole('tab', { name: 'National' }))
  expect(await screen.findByRole('region', { name: 'National Playoffs' })).toBeInTheDocument()
  expect(within(screen.getByRole('region', { name: 'National Toilet Bowl' })).queryByText(/relegated/)).not.toBeInTheDocument()
})

it('reseeds round two from round one', async () => {
  // Week 15 is over: 6 beat 3 and 4 beat 5, so seed 1 meets the lowest seed left (6) and 2 meets 4.
  stubSleeper(16, { 3: 100, 6: 120, 4: 130, 5: 90 })
  renderHome()

  const playoffs = await screen.findByRole('region', { name: 'Premier Playoffs' })
  expect(within(playoffs).getByRole('button', { name: /^Semifinal: Johnkshire Cats v Raging Rhinos/ })).toBeInTheDocument()
  expect(within(playoffs).getByRole('button', { name: /^Semifinal: Shton's Strikers v Frank's Little Beauties/ })).toBeInTheDocument()
  expect(within(playoffs).getByRole('button', { name: /^5th Place: The Stallions v Team Jacamart/ })).toBeInTheDocument()
})
