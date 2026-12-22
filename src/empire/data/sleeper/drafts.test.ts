import type { RawDraft, RawDraftPick } from './raw'
import { resolveTest } from '@/empire/test/sleeperFixtures'
import { normalizeSeasonDrafts } from './drafts'

function rawPick(pickNo: number, round: number, slot: number, rosterId: number, pickedBy: string): RawDraftPick {
  return { pick_no: pickNo, round, draft_slot: slot, roster_id: rosterId, player_id: `p${pickNo}`, picked_by: pickedBy, metadata: { first_name: 'Pat', last_name: `No${pickNo}`, position: 'RB', team: 'CHI' } }
}

function rawDraft(id: string, start: number, overrides: Partial<RawDraft> = {}): RawDraft {
  return { draft_id: id, season: '2019', type: 'snake', status: 'complete', start_time: start, settings: { rounds: 2, teams: 2 }, slot_to_roster_id: { '': null, '1': 2, '2': 1 }, ...overrides }
}

// Slot 1 is roster 2's, slot 2 roster 1's. Roster 1 traded its round-2 pick (2.01 in the snake) to roster 2.
const picks = [rawPick(1, 1, 1, 2, 'u2'), rawPick(2, 1, 2, 1, 'u1'), rawPick(3, 2, 2, 2, 'u2'), rawPick(4, 2, 1, 2, 'u2')]
const seasonManager = (rosterId: number) => `season-${rosterId}`

describe('normalizeSeasonDrafts', () => {
  const drafts = normalizeSeasonDrafts(
    '2019',
    [
      { draft: rawDraft('rookie', 200, { type: 'linear' }), picks: [] },
      { draft: rawDraft('startup', 100), picks },
    ],
    { firstSeason: true, resolve: resolveTest, seasonManager },
  ).drafts

  it('orders drafts by start; the first of the first season is the startup', () => {
    expect(drafts.map((d) => [d.id, d.kind, d.format])).toEqual([
      ['startup', 'startup', 'snake'],
      ['rookie', 'rookie', 'linear'],
    ])
  })

  it("lists teams in slot order with who ran each at the draft", () => {
    expect(drafts[0]!.teams).toEqual([
      { rosterId: 2, managerId: 'm2' },
      { rosterId: 1, managerId: 'm1' },
    ])
  })

  it("records each pick's maker and original owner, and its place in the round", () => {
    const traded = drafts[0]!.picks[2]!
    expect(traded).toMatchObject({ overall: 3, round: 2, pickInRound: 1, rosterId: 2, originalRosterId: 1 })
    expect(traded.player).toEqual({ id: 'p3', name: 'Pat No3', position: 'RB', nflTeam: 'CHI' })
  })

  it("falls back to the season's manager when no one made most of a team's picks", () => {
    const orphaned = [rawPick(1, 1, 1, 2, ''), rawPick(2, 1, 2, 1, 'u1')]
    const [d] = normalizeSeasonDrafts('2020', [{ draft: rawDraft('x', 1), picks: orphaned }], { firstSeason: false, resolve: resolveTest, seasonManager }).drafts
    expect(d!.kind).toBe('rookie')
    expect(d!.teams[0]).toEqual({ rosterId: 2, managerId: 'season-2' })
  })

  it('refuses picks without a slot map, rather than guess whose picks they were', () => {
    expect(() =>
      normalizeSeasonDrafts('2019', [{ draft: rawDraft('x', 1, { slot_to_roster_id: null }), picks }], { firstSeason: false, resolve: resolveTest, seasonManager }),
    ).toThrow('no slot_to_roster_id')
  })

  it('refuses a draft type it does not model', () => {
    expect(() => normalizeSeasonDrafts('2019', [{ draft: rawDraft('x', 1, { type: 'auction' }), picks }], { firstSeason: false, resolve: resolveTest, seasonManager })).toThrow(
      'unsupported draft type "auction"',
    )
  })
})
