import { assertDrafts, assertLineups, assertManifest, assertPlayers, assertSeason, assertSecondChance, assertTransactions } from './validate'
import { fourTeamSeason } from '@/empire/test/seasonFixture'

// Every synced file, loaded by Vite at test time.
const FILES: Record<string, unknown> = import.meta.glob('/public/empire/data/**/*.json', { eager: true, import: 'default' })
const read = (path: string): unknown => FILES[`/public/empire/data/${path}`]
const years = [...new Set(Object.keys(FILES).map((f) => /\/(\d{4})\//.exec(f)?.[1]).filter((y): y is string => y !== undefined))].sort()

describe('the synced files', () => {
  // The sync and the validators are both written from types.ts; this keeps them honest with each other.
  it.each(years)('%s passes every validator', (year) => {
    expect(assertSeason(read(`${year}/season.json`), 'season').year).toBe(year)
    expect(assertLineups(read(`${year}/lineups.json`), 'lineups').weeks.length).toBeGreaterThan(0)
    expect(assertDrafts(read(`${year}/drafts.json`), 'drafts').drafts.length).toBeGreaterThan(0)
    assertTransactions(read(`${year}/transactions.json`), 'transactions')
  })

  it('include the manifest and the player map', () => {
    expect(assertManifest(read('seasons.json'), 'seasons').seasons.map((s) => s.year)).toEqual(years)
    expect(Object.keys(assertPlayers(read('players.json'), 'players')).length).toBeGreaterThan(1000)
  })

  it('include the second-chance drafts, every player matched to Sleeper', () => {
    const { drafts } = assertSecondChance(read('second-chance.json'), 'second-chance')
    expect(drafts.map((d) => d.year)).toEqual(['2020', '2022', '2023', '2025', '2026'])
    const players = drafts.flatMap((d) => d.selections).filter((s) => s.kind === 'player')
    expect(players.filter((s) => s.playerId === null)).toEqual([])
  })
})

describe('validators', () => {
  it('name the first thing wrong', () => {
    const bad = { ...fourTeamSeason(), teams: [{ ...fourTeamSeason().teams[0], record: { wins: '4', losses: 0, ties: 0 } }] }
    expect(() => assertSeason(bad, '2024/season.json')).toThrow('2024/season.json.teams[0].record.wins: expected a number')
    expect(() => assertSeason({ ...fourTeamSeason(), status: 'archived' }, 's')).toThrow('s.status: expected one of')
    expect(() => assertSeason({ ...fourTeamSeason(), schemaVersion: 2 }, 's')).toThrow('s.schemaVersion')
  })
})
