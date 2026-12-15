import { fetchLiveLineups, fetchLiveSeason, fetchLiveTeamPoints, fetchLiveWeekLineups, fetchLiveWeeksGames, fetchMissingPlayers, fetchNflState } from './liveSleeper'

// Real ffu-001/ffu-002 sleeper owner ids from src/config/members.ts; 'owner-unmapped' deliberately
// isn't in MEMBERS, standing in for a new member not yet added to config (the day-one-of-2026 case).
const ROSTERS = [
  { roster_id: 1, owner_id: '331590801261883392' }, // ffu-001
  { roster_id: 2, owner_id: '396808818157182976' }, // ffu-002
  { roster_id: 3, owner_id: 'owner-unmapped' },
  { roster_id: 4, owner_id: 'owner-unmapped-2' },
]

const WEEK_1_MATCHUPS = [
  { roster_id: 1, matchup_id: 10, points: 100.5, starters: ['p1', 'p2'], starters_points: [60, 40.5], players: ['p1', 'p2', 'p3'], players_points: { p1: 60, p2: 40.5, p3: 5 } },
  { roster_id: 2, matchup_id: 10, points: 90.25, starters: ['p4'], starters_points: [90.25], players: ['p4'], players_points: { p4: 90.25 } },
  { roster_id: 3, matchup_id: 11, points: 80 },
  { roster_id: 4, matchup_id: 11, points: 70 },
]

function mapFetch(requested: string): Promise<Response> {
  const url = requested.split('?')[0] ?? requested // a fresh read adds a cache-busting query
  const ok = (body: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => body } as Response)
  if (url.endsWith('/state/nfl')) return ok({ week: 5, season_type: 'regular', season: '2025', season_start_date: '2025-09-04' })
  if (url.endsWith('/league/lg1')) return ok({ roster_positions: ['QB', 'RB', 'BN', 'BN'], scoring_settings: { rec: 0.5 } })
  if (url.endsWith('/league/lg1/rosters')) return ok(ROSTERS)
  if (url.endsWith('/league/lg1/matchups/1')) return ok(WEEK_1_MATCHUPS)
  if (url.endsWith('/league/lg1/matchups/2')) return ok([])
  return Promise.resolve({ ok: false, status: 404, json: async () => ({}) } as Response)
}

afterEach(() => vi.unstubAllGlobals())
beforeEach(() => vi.stubGlobal('fetch', vi.fn(mapFetch)))

describe('fetchNflState', () => {
  it('maps Sleeper snake_case fields to our shape', async () => {
    expect(await fetchNflState()).toEqual({ week: 5, seasonType: 'regular', year: '2025', seasonStartDate: '2025-09-04' })
  })
})

describe('fetchLiveSeason', () => {
  it('maps a resolvable pairing to a Game via the roster->ffuId map', async () => {
    const data = await fetchLiveSeason('PREMIER', '2025', 'lg1', 1)
    expect(data.games).toHaveLength(1)
    expect(data.games[0]).toEqual({
      week: 1,
      isPlayoff: false,
      participants: [
        { memberId: 'ffu-001', score: 100.5 },
        { memberId: 'ffu-002', score: 90.25 },
      ],
    })
  })

  it('drops a pairing where a roster has no matching Member yet, and warns', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const data = await fetchLiveSeason('PREMIER', '2025', 'lg1', 1)
    expect(data.games.some((g) => g.participants.some((p) => p.memberId.startsWith('owner-')))).toBe(false)
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })

  it('memberIds only includes mapped rosters', async () => {
    const data = await fetchLiveSeason('PREMIER', '2025', 'lg1', 1)
    expect(new Set(data.memberIds)).toEqual(new Set(['ffu-001', 'ffu-002']))
  })

  it('fetches every week from 1 through currentWeek', async () => {
    const fetchMock = vi.fn(mapFetch)
    vi.stubGlobal('fetch', fetchMock)
    await fetchLiveSeason('PREMIER', '2025', 'lg1', 2)
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/matchups/1'))
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/matchups/2'))
  })
})

describe('fetchLiveLineups', () => {
  it('builds starters + bench for each named member from the matchup entry', async () => {
    const data = await fetchLiveLineups(['lg1', 'lg1'], 1, ['ffu-001', 'ffu-002'])
    expect(data.slots).toEqual(['QB', 'RB'])
    const [a, b] = data.teams
    expect(a).toEqual({ memberId: 'ffu-001', starters: [{ playerId: 'p1', points: 60 }, { playerId: 'p2', points: 40.5 }], bench: [{ playerId: 'p3', points: 5 }], reserve: [] })
    expect(b).toEqual({ memberId: 'ffu-002', starters: [{ playerId: 'p4', points: 90.25 }], bench: [], reserve: [] })
  })

  it('moves a roster\'s injured-reserve players out of the bench into `reserve`', async () => {
    const withIr = ROSTERS.map((r) => (r.roster_id === 1 ? { ...r, reserve: ['p3'] } : r))
    vi.stubGlobal('fetch', vi.fn((url: string) => (url.endsWith('/rosters') ? Promise.resolve({ ok: true, status: 200, json: async () => withIr } as Response) : mapFetch(url))))
    const [a] = (await fetchLiveLineups(['lg1', 'lg1'], 1, ['ffu-001', 'ffu-002'])).teams
    expect(a.bench).toEqual([])
    expect(a.reserve).toEqual([{ playerId: 'p3', points: 5 }])
  })

  it('keeps an empty starting slot (Sleeper id "0") as null in its place', async () => {
    const withEmpty = WEEK_1_MATCHUPS.map((e) => (e.roster_id === 1 ? { ...e, starters: ['0', 'p2'], starters_points: [0, 40.5] } : e))
    vi.stubGlobal('fetch', vi.fn((url: string) => (url.endsWith('/matchups/1') ? Promise.resolve({ ok: true, status: 200, json: async () => withEmpty } as Response) : mapFetch(url))))
    const [a] = (await fetchLiveLineups(['lg1', 'lg1'], 1, ['ffu-001', 'ffu-002'])).teams
    expect(a.starters).toEqual([null, { playerId: 'p2', points: 40.5 }])
  })

  it('reads each team from its own league for a cross-league (Cup) game', async () => {
    // lg2 rosters ffu-002 as roster 1, so its lineup there is roster 1's entry, not lg1's.
    const lg2Rosters = [{ roster_id: 1, owner_id: '396808818157182976' }]
    const lg2Matchups = [{ roster_id: 1, matchup_id: 1, starters: ['p9'], starters_points: [12], players: ['p9'], players_points: { p9: 12 } }]
    const fetch = vi.fn((requested: string) => {
      const url = requested.split('?')[0] ?? requested
      const ok = (body: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => body } as Response)
      if (url.endsWith('/league/lg2')) return ok({ roster_positions: ['QB'], scoring_settings: {} })
      if (url.endsWith('/league/lg2/rosters')) return ok(lg2Rosters)
      if (url.endsWith('/league/lg2/matchups/1')) return ok(lg2Matchups)
      return mapFetch(requested)
    })
    vi.stubGlobal('fetch', fetch)
    const data = await fetchLiveLineups(['lg1', 'lg2'], 1, ['ffu-001', 'ffu-002'])
    expect(data.teams.map((t) => t.starters)).toEqual([
      [{ playerId: 'p1', points: 60 }, { playerId: 'p2', points: 40.5 }],
      [{ playerId: 'p9', points: 12 }],
    ])
    // Slots and scoring are the first team's league's.
    expect(data.slots).toEqual(['QB', 'RB'])
  })

  it('carries the league\'s scoring rules for projecting', async () => {
    expect((await fetchLiveLineups(['lg1', 'lg1'], 1, ['ffu-001', 'ffu-002'])).scoring).toEqual({ rec: 0.5 })
  })
})

describe('fetchLiveWeekLineups', () => {
  it('returns a lineup for every mapped roster (unmapped ones are dropped)', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const data = await fetchLiveWeekLineups('lg1', 1)
    expect(data.teams.map((t) => t.memberId)).toEqual(['ffu-001', 'ffu-002'])
  })
})

// The home page reads the season, then polls the week in progress, then reads lineups for its
// projections: every one of those used to re-ask for rosters and the week's matchups.
describe('shared Sleeper reads', () => {
  it('reads rosters and a week\'s matchups once across the season, the poll and the lineups', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const fetchMock = vi.fn(mapFetch)
    vi.stubGlobal('fetch', fetchMock)
    await fetchLiveSeason('PREMIER', '2025', 'lg1', 1)
    await fetchLiveWeeksGames('lg1', [1])
    await fetchLiveWeekLineups('lg1', 1)
    const urls = fetchMock.mock.calls.map(([url]) => url.replace(/^.*\/v1/, ''))
    expect(urls.sort()).toEqual(['/league/lg1', '/league/lg1/matchups/1', '/league/lg1/rosters'])
  })

  it('reads a polled week past the CDN, and the lineups then reuse that answer', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const fetchMock = vi.fn(mapFetch)
    vi.stubGlobal('fetch', fetchMock)
    await fetchLiveWeeksGames('lg1', [1], { fresh: true })
    await fetchLiveWeekLineups('lg1', 1)
    const matchupReads = fetchMock.mock.calls.map(([url]) => url).filter((url) => url.includes('/matchups/1'))
    expect(matchupReads).toHaveLength(1)
    expect(matchupReads[0]).toMatch(/\?_=\d+$/)
  })
})

describe('fetchLiveTeamPoints', () => {
  it("reads every mapped team's points, a team on a bye included", async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const bye = [{ roster_id: 1, matchup_id: null, points: 88.4 }, ...WEEK_1_MATCHUPS.slice(1)]
    vi.stubGlobal('fetch', vi.fn((url: string) => (url.includes('/matchups/') ? Promise.resolve({ ok: true, status: 200, json: async () => bye } as Response) : mapFetch(url))))
    expect(await fetchLiveTeamPoints('lg1', [15])).toEqual([
      { week: 15, memberId: 'ffu-001', points: 88.4 },
      { week: 15, memberId: 'ffu-002', points: 90.25 },
    ])
  })
})

describe('fetchMissingPlayers', () => {
  // A week mapFetch has no projections for (a 404), so names fall through to the directory.
  // Projections are cached per week for the session, so each case uses its own.
  const NO_PROJECTIONS = { year: '2031', week: 1 }

  it('only fetches ids absent from the known static map', async () => {
    const fetchMock = vi.fn((url: string) => {
      if (url.endsWith('/players/nfl')) return Promise.resolve({ ok: true, status: 200, json: async () => ({ p3: { full_name: 'Third Player', position: 'WR' } }) } as Response)
      return mapFetch(url)
    })
    vi.stubGlobal('fetch', fetchMock)
    const out = await fetchMissingPlayers(['p1', 'p3'], { p1: { name: 'Known Player', position: 'QB' } }, NO_PROJECTIONS)
    expect(out).toEqual({ p3: { name: 'Third Player', position: 'WR' } })
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/players/nfl'))
  })

  it('names a player from the week\'s projections before reaching for the directory', async () => {
    const projections = [
      { player_id: 'p3', team: 'DET', stats: { rec: 2 }, player: { first_name: 'Sione', last_name: 'Vaki', position: 'RB' } },
      { player_id: 'p4', team: 'CHI', stats: {}, player: { first_name: 'Other', last_name: 'Guy', position: 'WR' } },
    ]
    const fetchMock = vi.fn((url: string) => {
      if (url.includes('/projections/nfl/2031/2')) return Promise.resolve({ ok: true, status: 200, json: async () => projections } as Response)
      return mapFetch(url)
    })
    vi.stubGlobal('fetch', fetchMock)
    const out = await fetchMissingPlayers(['p1', 'p3'], { p1: { name: 'Known Player', position: 'QB' } }, { year: '2031', week: 2 })
    expect(out).toEqual({ p3: { name: 'Sione Vaki', position: 'RB' } })
    expect(fetchMock).not.toHaveBeenCalledWith(expect.stringContaining('/players/nfl'))
  })

  it('skips the network call entirely when nothing is missing', async () => {
    const fetchMock = vi.fn(mapFetch)
    vi.stubGlobal('fetch', fetchMock)
    const out = await fetchMissingPlayers(['p1'], { p1: { name: 'Known Player', position: 'QB' } }, NO_PROJECTIONS)
    expect(out).toEqual({})
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
