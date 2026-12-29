import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { Records } from './Records'

// Records loads EVERY season — serve them all from a glob-built path→JSON map.
const modules = import.meta.glob('../../public/data/**/*.json', { eager: true, import: 'default' })
const FILES: Record<string, unknown> = {}
for (const [path, mod] of Object.entries(modules)) {
  FILES[path.replace('../../public', '')] = mod
}

afterEach(() => vi.unstubAllGlobals())

it('loads all seasons and renders a records leaderboard with pagination', async () => {
  vi.stubGlobal('fetch', (url: string) => {
    const body = FILES[url]
    return Promise.resolve(
      body === undefined
        ? ({ ok: false, status: 404, json: async () => ({}) } as Response)
        : ({ ok: true, status: 200, json: async () => body } as Response),
    )
  })

  render(
    <MemoryRouter initialEntries={['/records']}>
      <Routes>
        <Route path="records" element={<Records />} />
      </Routes>
    </MemoryRouter>,
  )

  // Mode selector (dropdown) is present immediately; the table fills once all seasons resolve.
  expect(screen.getByRole('combobox', { name: 'Record type' })).toBeInTheDocument()
  await waitFor(() => expect(screen.getByText('Page 1 of', { exact: false })).toBeInTheDocument())
  // pageSize 15 → 15 body rows + 1 header row.
  expect(screen.getAllByRole('row').length).toBe(16)
})

it('offers the highest score in a loss and the highest low scores', async () => {
  vi.stubGlobal('fetch', (url: string) => {
    const body = FILES[url]
    return Promise.resolve(
      body === undefined
        ? ({ ok: false, status: 404, json: async () => ({}) } as Response)
        : ({ ok: true, status: 200, json: async () => body } as Response),
    )
  })
  const show = (record: string) =>
    render(
      <MemoryRouter initialEntries={[`/records?record=${record}`]}>
        <Routes>
          <Route path="records" element={<Records />} />
        </Routes>
      </MemoryRouter>,
    )

  const select = () => screen.getByRole('combobox', { name: 'Record type' })
  const { unmount } = show('highLoss')
  expect(select()).toHaveValue('highLoss')
  await waitFor(() => expect(screen.getByText('Page 1 of', { exact: false })).toBeInTheDocument())
  // Every row lost: the opponent's score (in brackets) beats the team's.
  for (const row of screen.getAllByRole('row').slice(1, 6)) {
    const cells = row.querySelectorAll('td')
    const score = Number(cells[2]?.textContent)
    const opp = Number(/\(([\d.]+)\)/.exec(cells[3]?.textContent ?? '')?.[1])
    expect(opp).toBeGreaterThan(score)
  }
  unmount()

  show('highLow')
  expect(select()).toHaveValue('highLow')
  await waitFor(() => expect(screen.getByText('Page 1 of', { exact: false })).toBeInTheDocument())
})

it('counts the regular season by default, and only the games switched on', async () => {
  vi.stubGlobal('fetch', (url: string) => {
    const body = FILES[url]
    return Promise.resolve(
      body === undefined
        ? ({ ok: false, status: 404, json: async () => ({}) } as Response)
        : ({ ok: true, status: 200, json: async () => body } as Response),
    )
  })
  const show = (query: string) =>
    render(
      <MemoryRouter initialEntries={[`/records${query}`]}>
        <Routes>
          <Route path="records" element={<Records />} />
        </Routes>
      </MemoryRouter>,
    )
  // The When column says "Wk N" for a regular-season game and names the round otherwise.
  const whens = () => screen.getAllByRole('row').slice(1).map((row) => row.lastElementChild?.textContent ?? '')

  const first = show('')
  await waitFor(() => expect(screen.getByText('Page 1 of', { exact: false })).toBeInTheDocument())
  expect(whens().every((w) => /Wk \d+$/.test(w))).toBe(true)
  first.unmount()

  const post = show('?games=postseason')
  await waitFor(() => expect(screen.getByText('Page 1 of', { exact: false })).toBeInTheDocument())
  expect(screen.getByRole('button', { name: 'Postseason' })).toHaveAttribute('aria-pressed', 'true')
  expect(whens().some((w) => /Wk \d+$/.test(w))).toBe(false)
  post.unmount()

  // A floor is a regular-season record: with the regular season off there are none, and it says why.
  show('?record=highLow&games=postseason')
  expect(await screen.findByText(/switch Regular season on/)).toBeInTheDocument()
})
