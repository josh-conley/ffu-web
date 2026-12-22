import type { RawDraftPick } from './raw'
import { rawRoster, rawTransaction, resolveTest } from '@/empire/test/sleeperFixtures'
import { majorityPicker, resolveRosterManager } from './managers'

const pick = (rosterId: number, pickedBy: string): RawDraftPick => ({ round: 1, pick_no: 1, draft_slot: 1, roster_id: rosterId, player_id: '1', picked_by: pickedBy, metadata: {} })
const users = [{ user_id: 'u1', display_name: 'One' }]
const none = { users, transactions: [], draftPicks: [] }

describe('resolveRosterManager', () => {
  it("uses Sleeper's owner when there is one", () => {
    expect(resolveRosterManager(rawRoster(1, 'u1'), none, resolveTest)).toEqual({ managerId: 'm1', source: 'owner', ownerName: 'One' })
  })

  it('marks an owner missing from config as unregistered, keeping their Sleeper name', () => {
    const r = resolveRosterManager(rawRoster(1, 'u9'), { ...none, users: [{ user_id: 'u9', display_name: 'Newbie' }] }, resolveTest)
    expect(r).toEqual({ managerId: null, source: 'unregistered', ownerName: 'Newbie' })
  })

  it('without an owner, takes whoever made the roster its latest moves (failed claims count)', () => {
    const transactions = [
      rawTransaction({ creator: 'u2', roster_ids: [1], created: 5 }),
      rawTransaction({ creator: 'u3', roster_ids: [1], created: 9, type: 'waiver', status: 'failed' }),
      // Not evidence: a trade (either side may file it), and other rosters' moves.
      rawTransaction({ creator: 'u4', roster_ids: [1, 2], created: 20, type: 'trade' }),
      rawTransaction({ creator: 'u4', roster_ids: [2], created: 30 }),
    ]
    expect(resolveRosterManager(rawRoster(1, null), { ...none, transactions }, resolveTest)).toEqual({ managerId: 'm3', source: 'moves', ownerName: null })
  })

  it('without moves either, takes whoever made most of its draft picks', () => {
    const draftPicks = [pick(1, 'u2'), pick(1, 'u2'), pick(1, 'u3'), pick(2, 'u4')]
    expect(resolveRosterManager(rawRoster(1, null), { ...none, draftPicks }, resolveTest)).toEqual({ managerId: 'm2', source: 'draft', ownerName: null })
  })
})

describe('majorityPicker', () => {
  it('needs more than half of all the picks, empty ones included', () => {
    expect(majorityPicker([pick(1, 'u1'), pick(1, 'u1'), pick(1, '')])).toBe('u1')
    // An orphaned team on autopick, with one pick made for it by the commissioner.
    expect(majorityPicker([pick(1, ''), pick(1, ''), pick(1, ''), pick(1, 'u1')])).toBeUndefined()
    expect(majorityPicker([pick(1, 'u1'), pick(1, 'u2')])).toBeUndefined()
    expect(majorityPicker([])).toBeUndefined()
  })
})
