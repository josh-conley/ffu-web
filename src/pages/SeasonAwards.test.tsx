import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { nameForYear } from '@/config'
import { SeasonAwards } from './SeasonAwards'

// Page renders against the real data files, so assertions stay true as seasons are added.
const modules = import.meta.glob('../../public/data/**/*.json', { eager: true, import: 'default' })
const FILES: Record<string, unknown> = {}
for (const [path, mod] of Object.entries(modules)) FILES[path.replace('../../public', '')] = mod

interface SeasonFile {
  teams: { memberId: string; finalPlacement?: number }[]
}
interface Manifest {
  seasons: { tier: string; year: string }[]
}
const manifest = (FILES['/data/seasons.json'] as Manifest).seasons
const seasonFile = (year: string, tier: string) => FILES[`/data/${year}/${tier.toLowerCase()}.json`] as SeasonFile
const completedYears = [...new Set(manifest.map((s) => s.year))]
  .filter((year) => manifest.some((s) => s.year === year && seasonFile(year, s.tier).teams.some((t) => t.finalPlacement === 1)))
  .sort()
  .reverse()
const latestCompleted = completedYears[0]!

const renderAt = (entry = '/season-awards') => {
  vi.stubGlobal('fetch', (url: string) => {
    const body = FILES[url]
    return Promise.resolve(
      body === undefined
        ? ({ ok: false, status: 404, json: async () => ({}) } as Response)
        : ({ ok: true, status: 200, json: async () => body } as Response),
    )
  })
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="season-awards" element={<SeasonAwards />} />
      </Routes>
    </MemoryRouter>,
  )
}

const ready = () => waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Season Awards'))

afterEach(() => vi.unstubAllGlobals())

it('opens on the newest completed season with champions, awards and final standings', async () => {
  renderAt()
  await ready()

  expect(screen.getByText(`The Year in FFU · ${latestCompleted}`)).toBeInTheDocument()
  expect(screen.getByRole('combobox', { name: 'Season' })).toHaveValue(latestCompleted)

  const premier = seasonFile(latestCompleted, 'premier')
  const championId = premier.teams.find((t) => t.finalPlacement === 1)!.memberId
  const championName = nameForYear(championId, latestCompleted) ?? championId
  expect(screen.getByRole('heading', { name: /Premier Champion/i })).toBeInTheDocument()
  expect(screen.getAllByText(championName).length).toBeGreaterThan(0)

  for (const label of ['UPR No. 1', 'Top Scorer', 'Highest Score', 'Lowest Score', 'Biggest Blowout', 'Closest Game', 'Best Lineup Setter', 'Most Left on the Bench', 'Milestones Reached']) {
    expect(screen.getByText(label)).toBeInTheDocument()
  }
  expect(screen.getAllByRole('table')).toHaveLength(3)
  // 2025: three up/down where the tier allows — Premier 3 down, Masters 3 up + 3 down, National 3 up.
  expect(screen.getAllByText('Promoted')).toHaveLength(6)
  expect(screen.getAllByText('Relegated')).toHaveLength(6)
})

it('switches seasons from the URL-backed picker and explains missing lineup awards', async () => {
  renderAt()
  await ready()
  const user = userEvent.setup()
  await user.selectOptions(screen.getByRole('combobox', { name: 'Season' }), '2019')

  await waitFor(() => expect(screen.getByText('The Year in FFU · 2019')).toBeInTheDocument())
  expect(screen.queryByText('Best Lineup Setter')).not.toBeInTheDocument()
  expect(screen.getByText(/Lineup efficiency is available from 2021/)).toBeInTheDocument()
})

it('honours a valid year in the URL', async () => {
  renderAt('/season-awards?year=2019')
  await ready()
  expect(screen.getByText('The Year in FFU · 2019')).toBeInTheDocument()
})
