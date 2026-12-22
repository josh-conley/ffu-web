import type { SeasonDrafts } from '@/empire/data/types'
import { fourTeamSeason } from '@/empire/test/seasonFixture'
import { nextFirstHolder } from './drafts'
import { pickValue } from './pickValue'

const drafts: SeasonDrafts = {
  schemaVersion: 1,
  year: '2025',
  drafts: [
    {
      id: 'd',
      year: '2025',
      kind: 'rookie',
      format: 'linear',
      rounds: 1,
      startTime: null,
      complete: true,
      teams: [],
      picks: [{ overall: 2, round: 1, pickInRound: 2, rosterId: 4, originalRosterId: 3, player: { id: '9', name: 'Rookie', position: 'RB', nflTeam: null } }],
    },
  ],
}

describe('pickValue', () => {
  it("is the pick it became once drafted, found by the ORIGINAL team's round", () => {
    expect(pickValue({ round: 1, originalRosterId: 3 }, drafts, undefined)).toMatchObject({ kind: 'drafted', pick: { overall: 2, rosterId: 4 } })
  })

  it("is its slot once the season before is over: the champion picks last, last place first", () => {
    // fourTeamSeason: 1 won the title, 3 finished 4th.
    const previous = fourTeamSeason()
    expect(pickValue({ round: 2, originalRosterId: 1 }, undefined, previous)).toEqual({ kind: 'slotted', round: 2, pickInRound: 4 })
    expect(pickValue({ round: 1, originalRosterId: 3 }, undefined, previous)).toEqual({ kind: 'slotted', round: 1, pickInRound: 1 })
  })

  it('is future until then', () => {
    expect(pickValue({ round: 1, originalRosterId: 3 }, undefined, undefined)).toEqual({ kind: 'future' })
    expect(pickValue({ round: 1, originalRosterId: 3 }, undefined, fourTeamSeason({ brackets: { winners: [], consolation: [] } }))).toEqual({ kind: 'future' })
  })
})

describe('nextFirstHolder', () => {
  it("is the team itself unless Sleeper lists its next year's 1st as traded", () => {
    const s = fourTeamSeason({ year: '2026', tradedPicks: [{ season: '2027', round: 1, originalRosterId: 2, ownerRosterId: 4 }, { season: '2028', round: 1, originalRosterId: 1, ownerRosterId: 3 }] })
    expect(nextFirstHolder(s, 1)).toBe(1)
    expect(nextFirstHolder(s, 2)).toBe(4)
  })
})
