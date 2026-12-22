import { EmpireProvider } from './index'
import type { LiveProvider } from './liveProvider'
import type { StaticProvider } from './staticProvider'
import { fourTeamSeason } from '@/empire/test/seasonFixture'

const synced = fourTeamSeason({ year: '2025' })
const live = fourTeamSeason({ year: '2026', status: 'in_season' })

function make(liveYear: string | null) {
  const files = {
    getSeasons: vi.fn(async () => [
      { year: '2025', status: 'complete' as const },
      { year: '2026', status: 'complete' as const },
    ]),
    getSeason: vi.fn(async () => synced),
    getPlayers: vi.fn(async () => ({ '1': { name: 'Known', position: 'QB', team: null } })),
    getSecondChanceDrafts: vi.fn(async () => []),
  }
  const sleeper = {
    getSeason: vi.fn(async () => live),
    summary: vi.fn(async (year: string) => ({ year, status: 'in_season' as const })),
    playersMissingFrom: vi.fn(async () => ({ '2': { name: 'New', position: 'WR', team: null } })),
  }
  return { files, sleeper, provider: new EmpireProvider(files as unknown as StaticProvider, sleeper as unknown as LiveProvider, liveYear) }
}

describe('EmpireProvider', () => {
  it('reads the live year from Sleeper and every other year from the files', async () => {
    const { provider, files, sleeper } = make('2026')
    expect(await provider.getSeason('2026')).toBe(live)
    expect(await provider.getSeason('2025')).toBe(synced)
    expect(sleeper.getSeason).toHaveBeenCalledTimes(1)
    expect(files.getSeason).toHaveBeenCalledTimes(1)
  })

  it("lists the live season with Sleeper's status, adding it if it was never synced", async () => {
    const { provider } = make('2027')
    expect(await provider.getSeasons()).toEqual([
      { year: '2025', status: 'complete' },
      { year: '2026', status: 'complete' },
      { year: '2027', status: 'in_season' },
    ])
    expect((await make('2026').provider.getSeasons()).at(-1)).toEqual({ year: '2026', status: 'in_season' })
  })

  it('is fully static with no live year', async () => {
    const { provider, sleeper } = make(null)
    await provider.getSeasons()
    await provider.getSeason('2026')
    expect(await provider.getPlayers(['2'])).toEqual({ '1': { name: 'Known', position: 'QB', team: null } })
    expect(sleeper.getSeason).not.toHaveBeenCalled()
    expect(sleeper.playersMissingFrom).not.toHaveBeenCalled()
  })

  it('looks up players the synced map lacks', async () => {
    expect(Object.keys(await make('2026').provider.getPlayers(['1', '2']))).toEqual(['1', '2'])
  })
})
