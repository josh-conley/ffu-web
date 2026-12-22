import type { BracketMatch } from '@/empire/data/types'
import { decided, fourTeamSeason, season, team } from '@/empire/test/seasonFixture'
import { reigningChampion, repeatBid } from './reigning'

/** A semifinal still to be played, between 1 and 2. */
const pending: BracketMatch = { round: 1, match: 1, rosterIds: [1, 2], sources: [null, null], winner: null, loser: null, place: null }

describe('reigningChampion', () => {
  // fourTeamSeason: roster 1 (manager 'a') won the final.
  const last = fourTeamSeason({ year: '2025' })

  it("is last season's champion's roster this season, found by manager", () => {
    const now = season({ year: '2026', teams: [team(3, 'a'), team(1, 'z')] })
    expect(reigningChampion(last, now)).toBe(3)
  })

  it("doesn't pass to the roster's new manager when the champion leaves", () => {
    const now = season({ year: '2026', teams: [team(1, 'z'), team(2, 'b')] })
    expect(reigningChampion(last, now)).toBeNull()
  })

  it('is nobody without a previous season, or before its final', () => {
    const now = season({ year: '2026' })
    expect(reigningChampion(undefined, now)).toBeNull()
    expect(reigningChampion(season({ brackets: { winners: [pending], consolation: [] } }), now)).toBeNull()
  })
})

describe('repeatBid', () => {
  it('is alive before the bracket is set, and while the champion keeps winning', () => {
    expect(repeatBid(season({ status: 'in_season' }), 1)).toBe('alive')
    expect(repeatBid(season({ status: 'in_season', brackets: { winners: [pending], consolation: [] } }), 1)).toBe('alive')
  })

  it('is out once the champion misses the bracket or loses in it', () => {
    expect(repeatBid(season({ status: 'in_season', brackets: { winners: [pending], consolation: [] } }), 3)).toBe('out')
    expect(repeatBid(season({ status: 'in_season', brackets: { winners: [decided(1, 1, 2, 1)], consolation: [] } }), 1)).toBe('out')
  })

  it('is repeated when the champion wins the final again, out when someone else does', () => {
    expect(repeatBid(fourTeamSeason(), 1)).toBe('repeated')
    expect(repeatBid(fourTeamSeason(), 2)).toBe('out')
  })
})
