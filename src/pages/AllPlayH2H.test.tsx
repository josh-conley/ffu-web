import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AllPlayH2H } from './AllPlayH2H'

// Page renders against the real data files, so assertions stay true as seasons are added.
const modules = import.meta.glob('../../public/data/**/*.json', { eager: true, import: 'default' })
const FILES: Record<string, unknown> = {}
for (const [path, mod] of Object.entries(modules)) FILES[path.replace('../../public', '')] = mod

interface SeasonFile {
  teams: { memberId: string }[]
  games: { week: number; isPlayoff: boolean }[]
}

interface Manifest {
  seasons: { tier: string; year: string }[]
}

const manifest = (FILES['/data/seasons.json'] as Manifest).seasons
const seasonFile = (year: string, tier: string) =>
  FILES[`/data/${year}/${tier.toLowerCase()}.json`] as SeasonFile
const latestYear = [...new Set(manifest.map((s) => s.year))].sort().at(-1)!

/** Distinct teams across the manifest entries matching `predicate`. */
const teamsIn = (predicate: (s: { tier: string; year: string }) => boolean): number => {
  const ids = new Set<string>()
  for (const s of manifest.filter(predicate)) {
    for (const team of seasonFile(s.year, s.tier).teams) ids.add(team.memberId)
  }
  return ids.size
}

const renderAt = (entry = '/all-play') => {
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
        <Route path="all-play" element={<AllPlayH2H />} />
      </Routes>
    </MemoryRouter>,
  )
}

const ready = () => waitFor(() => expect(screen.getByRole('table')).toBeInTheDocument())
const rowCount = () => screen.getAllByRole('rowheader').length

afterEach(() => vi.unstubAllGlobals())

it('opens on the newest season and Premier, with a row and column per team', async () => {
  renderAt()
  await ready()

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('All-Play H2H')
  expect(screen.getByRole('combobox', { name: 'Year' })).toHaveValue(latestYear)
  expect(screen.getByRole('button', { name: 'Premier' })).toHaveAttribute('aria-pressed', 'true')

  const teams = teamsIn((s) => s.year === latestYear && s.tier === 'PREMIER')
  expect(rowCount()).toBe(teams)
  const headers = screen.getAllByRole('columnheader')
  expect(headers).toHaveLength(teams + 1)
  expect(headers[0]).toHaveTextContent('Team')
})

it('shows each team’s total all-play record in the first column', async () => {
  renderAt()
  await ready()
  expect(screen.getAllByRole('columnheader')[0]).toHaveTextContent(/Team.*Total/)
  for (const row of screen.getAllByRole('rowheader')) {
    expect(row.textContent).toMatch(/\d+-\d+(-\d+)?$/)
  }
})

it('widens to every league in the year, then to all time', async () => {
  const user = userEvent.setup()
  renderAt()
  await ready()

  await user.click(screen.getByRole('button', { name: 'All leagues' }))
  expect(screen.getByRole('button', { name: 'All leagues' })).toHaveAttribute('aria-pressed', 'true')
  const yearTeams = teamsIn((s) => s.year === latestYear)
  expect(rowCount()).toBe(yearTeams)

  await user.selectOptions(screen.getByRole('combobox', { name: 'Year' }), 'ALL')
  const allTeams = teamsIn(() => true)
  expect(rowCount()).toBe(allTeams)
  expect(screen.getAllByRole('columnheader')).toHaveLength(allTeams + 1)
})

it('honours URL filters and clamps a league that did not exist that year to Premier', async () => {
  renderAt('/all-play?year=2018&league=NATIONAL')
  await ready()
  expect(screen.getByRole('combobox', { name: 'Year' })).toHaveValue('2018')
  expect(screen.getByRole('button', { name: 'National' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.queryByRole('button', { name: 'Masters' })).not.toBeInTheDocument()
  expect(rowCount()).toBe(teamsIn((s) => s.year === '2018' && s.tier === 'NATIONAL'))
})

it('falls back to Premier when the URL asks for a league that did not exist in the year', async () => {
  renderAt('/all-play?year=2018&league=MASTERS')
  await ready()
  expect(screen.getByRole('button', { name: 'Premier' })).toHaveAttribute('aria-pressed', 'true')
  expect(rowCount()).toBe(teamsIn((s) => s.year === '2018' && s.tier === 'PREMIER'))
})
