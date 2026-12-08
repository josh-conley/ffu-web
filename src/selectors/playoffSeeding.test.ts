import type { SeasonData } from '@/data'
import { playedResults } from './playoffMachine'
import { playoffSeeding, type SeedRow } from './playoffSeeding'
import { levelOnHeadToHead, type SeedingResult, type SeedingTeam } from './playoffTiebreak'
import masters2022 from '../../public/data/2022/masters.json'
import national2022 from '../../public/data/2022/national.json'
import premier2022 from '../../public/data/2022/premier.json'
import national2023 from '../../public/data/2023/national.json'
import masters2024 from '../../public/data/2024/masters.json'
import national2024 from '../../public/data/2024/national.json'
import premier2024 from '../../public/data/2024/premier.json'
import masters2025 from '../../public/data/2025/masters.json'
import premier2025 from '../../public/data/2025/premier.json'

/** A result with scores: `winner` scored `w`, the other `l`. */
const game = (winner: string, loser: string, w = 100, l = 90): SeedingResult => ({
  memberIds: [winner, loser],
  winnerId: winner,
  scores: [w, l],
})
/** `n` identical results. */
const times = (n: number, result: SeedingResult): SeedingResult[] => Array.from({ length: n }, () => result)

/** How the team's place in its seeding pool was decided, if it was level with anyone there. */
const step = (r: SeedRow) => r.tiebreaks.at(-1)?.step

const seedsOf = (teams: SeedingTeam[], results: SeedingResult[]) => playoffSeeding(teams, results).map((r) => r.memberId)

describe('playoffSeeding — division winners', () => {
  // Three divisions of two. Division 1: A beats B. Division 2: C beats D. Division 3: E beats F.
  const teams: SeedingTeam[] = [
    { memberId: 'A', divisionId: 1 },
    { memberId: 'B', divisionId: 1 },
    { memberId: 'C', divisionId: 2 },
    { memberId: 'D', divisionId: 2 },
    { memberId: 'E', divisionId: 3 },
    { memberId: 'F', divisionId: 3 },
  ]
  const field = { teams: 4, byes: 2, divisionWinnerSeeds: 2 }

  it('gives seeds 1 and 2 to the two best division winners, even over a better wild card', () => {
    // B (5-1) has a better record than division-2 winner C (3-1), but only lost its division to A.
    const results = [
      ...times(6, game('A', 'X')),
      ...times(5, game('B', 'X')), game('A', 'B'),
      game('C', 'D'), ...times(2, game('C', 'X')), game('X', 'C'),
      ...times(2, game('D', 'X')),
      ...times(2, game('E', 'F')), ...times(2, game('X', 'E')),
    ]
    const rows = playoffSeeding(teams, results, field)
    expect(rows.slice(0, 2).map((r) => r.memberId)).toEqual(['A', 'C'])
    expect(rows.slice(0, 2).every((r) => r.divisionWinner && r.bye)).toBe(true)
    // B and D are better than C on record, but seed behind it.
    expect(rows.find((r) => r.memberId === 'B')!.seed).toBe(3)
  })

  it('only lifts the division WINNER: a losing team in a division is not guaranteed anything', () => {
    // Division 3: F (4-1) beats out E (1-4), so F is the winner; E stays out of a 4-team field.
    const rows = playoffSeeding(
      teams,
      [
        ...times(6, game('A', 'X')),
        ...times(5, game('C', 'X')),
        ...times(4, game('B', 'X')),
        ...times(4, game('D', 'X')),
        ...times(4, game('F', 'X')),
        game('E', 'F'), ...times(4, game('X', 'E')),
      ],
      field,
    )
    expect(rows.find((r) => r.memberId === 'F')!.divisionWinner).toBe(true)
    expect(rows.find((r) => r.memberId === 'E')).toMatchObject({ divisionWinner: false, inPlayoffs: false })
  })

  it('lifts a losing-record division winner over better wild cards into the last seed', () => {
    const rows = playoffSeeding(
      teams,
      [
        ...times(6, game('A', 'X')),
        ...times(5, game('C', 'X')),
        ...times(4, game('B', 'X')),
        ...times(4, game('D', 'X')),
        ...times(2, game('E', 'F')), ...times(3, game('X', 'E')), // E 2-3 wins div 3 over F 0-2
      ],
      field,
    )
    expect(rows.map((r) => r.memberId)).toEqual(['A', 'C', 'B', 'E', 'D', 'F'])
    const e = rows.find((r) => r.memberId === 'E')!
    expect(e).toMatchObject({ seed: 4, guaranteedSpot: true, inPlayoffs: true, divisionWinner: true })
    expect(rows.find((r) => r.memberId === 'D')!.inPlayoffs).toBe(false)
  })

  it('leaves the remaining division winner where it is when it is already in the field', () => {
    const rows = playoffSeeding(
      teams,
      [...times(6, game('A', 'X')), ...times(5, game('C', 'X')), ...times(4, game('E', 'X')), ...times(2, game('B', 'X'))],
      field,
    )
    expect(rows.find((r) => r.memberId === 'E')).toMatchObject({ seed: 3, guaranteedSpot: false })
  })
})

describe('playoffSeeding — tiebreakers (no divisions)', () => {
  const teams = ['A', 'B', 'C', 'D'].map((memberId) => ({ memberId }))

  it('breaks a two-way tie head to head, ahead of points for', () => {
    // A and B both 1-1; B beat A, but A scored far more.
    const results = [game('B', 'A', 80, 70), game('A', 'X', 200, 10), game('X', 'B', 81, 80)]
    const rows = playoffSeeding(teams.slice(0, 2), results)
    expect(rows.slice(0, 2).map((r) => [r.memberId, step(r)])).toEqual([['B', 'h2h'], ['A', 'h2h']])
  })

  it('goes to points for when head to head is split', () => {
    const results = [game('A', 'B', 100, 90), game('B', 'A', 150, 90)]
    expect(playoffSeeding(teams.slice(0, 2), results).map((r) => [r.memberId, step(r)])).toEqual([
      ['B', 'points'],
      ['A', 'points'],
    ])
  })

  it('in a 3+-way tie, uses each team\'s record against the whole group, then points for whoever is still level', () => {
    // A, B, C all 3-3. Among themselves A and B are both 2-1 and C 1-3. B beat A when they met, but
    // A and B are level on the GROUP record, so points for decides — as the old site and the 2025
    // Masters bracket did — not their own meeting.
    const results = [
      game('B', 'A', 90, 80),
      game('A', 'C', 200, 80),
      game('A', 'C', 200, 80),
      game('C', 'B', 90, 80),
      game('B', 'C', 90, 80),
      game('A', 'X'), game('X', 'A'), game('X', 'A'),
      game('B', 'X'), game('X', 'B'), game('X', 'B'),
      game('C', 'X'), game('C', 'X'),
    ]
    const rows = playoffSeeding(teams.slice(0, 3), results)
    expect(rows.map((r) => r.memberId)).toEqual(['A', 'B', 'C'])
    expect(rows.map(step)).toEqual(['points', 'points', 'h2h'])
  })

  it('counts a tie as half a win, on the record and head to head', () => {
    const rows = playoffSeeding(teams.slice(0, 2), [{ memberIds: ['A', 'B'], winnerId: null, scores: [90, 90] }, game('A', 'X')])
    expect(rows[0]).toMatchObject({ memberId: 'A', wins: 1, ties: 1, winPct: 0.75 })
  })

  it('treats teams that have not met as level head to head', () => {
    expect(seedsOf(teams.slice(0, 2), [game('A', 'X', 90), game('B', 'X', 120)])).toEqual(['B', 'A'])
  })
})

describe('playoffSeeding — reproduces the real playoff fields', () => {
  // A sanity check, not the spec (the bylaws are; this seeding is for the live season and the
  // playoff machine). The brackets record the seeding that was used, by hand: the two teams that
  // skip the first round are seeds 1–2, and the quarterfinals are 3 v 6 and 4 v 5. Past seasons were
  // not always seeded the same way, so not every year matches (DECISIONS 2026-12-01 and 2026-12-06);
  // these do.
  const seedsFor = (json: unknown) => {
    const season = json as SeasonData
    return new Map(playoffSeeding(season.teams, playedResults(season)).map((r) => [r.memberId, r.seed]))
  }
  it.each([
    ['2022 Premier', premier2022],
    ['2022 Masters', masters2022],
    ['2022 National', national2022],
    ['2023 National', national2023],
    ['2024 Premier', premier2024],
    ['2024 Masters', masters2024],
    ['2024 National', national2024],
    ['2025 Premier', premier2025],
    ['2025 Masters', masters2025],
  ])('%s', (_, json) => {
    const season = json as unknown as SeasonData
    const seedOf = seedsFor(json)
    const bracket = season.games.filter((g) => g.isPlayoff && g.bracket === 'championship')
    const pairs = (week: number) => bracket.filter((g) => g.week === week).map((g) => g.participants.map((p) => p.memberId))
    const quarters = pairs(Math.min(...bracket.map((g) => g.week)))
    const inQuarters = new Set(quarters.flat())
    const byes = pairs(Math.min(...bracket.map((g) => g.week)) + 1).flat().filter((id) => !inQuarters.has(id))
    expect(byes.map((id) => seedOf.get(id)).sort()).toEqual([1, 2])
    expect(quarters.map((pair) => pair.map((id) => seedOf.get(id)!).sort().join('v')).sort()).toEqual(['3v6', '4v5'])
  })

})

describe('playoffSeeding — the bylaws\' divisional order', () => {
  // Three divisions. 1: W1, A, B. 2: W2, C. 3: W3, D. Field of 6, two byes.
  const teams: SeedingTeam[] = [
    { memberId: 'W1', divisionId: 1 },
    { memberId: 'A', divisionId: 1 },
    { memberId: 'B', divisionId: 1 },
    { memberId: 'W2', divisionId: 2 },
    { memberId: 'C', divisionId: 2 },
    { memberId: 'W3', divisionId: 3 },
    { memberId: 'D', divisionId: 3 },
  ]
  const field = { teams: 4, byes: 2, divisionWinnerSeeds: 2 }

  it('keeps the third division winner out of the wild-card race (the 2026 Premier question)', () => {
    // W3 and D are level for division 3, W3 won both meetings, so W3 is the third division winner.
    // W3, D and C (division 2) all finish 3-3 and beat each other in a circle: W3 beat D, D beat C,
    // C beat W3. Comparing all three at once would put C in; but W3 is in as a division winner, and
    // between D and C for the one wild card, D beat C.
    const results = [
      ...times(6, game('W1', 'X')),
      ...times(6, game('W2', 'X')),
      game('W3', 'D'), game('W3', 'D'), game('C', 'W3'), game('X', 'W3'), game('W3', 'X'), game('X', 'W3'),
      game('D', 'C'), game('D', 'X'), game('D', 'X'), game('X', 'D'),
      game('C', 'X'), game('C', 'X'), game('X', 'C'), game('X', 'C'),
    ]
    const rows = playoffSeeding(teams.filter((t) => t.memberId !== 'A' && t.memberId !== 'B'), results, field)
    expect(rows.map((r) => r.memberId)).toEqual(['W1', 'W2', 'W3', 'D', 'C'])
    const d = rows.find((r) => r.memberId === 'D')!
    expect(d.tiebreaks.find((t) => t.context === 'wildCard')).toMatchObject({ step: 'h2h' })
    expect(rows.find((r) => r.memberId === 'W3')!.guaranteedSpot).toBe(false)
  })

  it('never seeds a team above a division rival that finished ahead of it', () => {
    // A and C are level at 4-2 for the one wild card. C beat A, but A's rival B (also 4-2) beat
    // C; A beat B. Division 1 is settled first (A over B), then A meets C, and C wins it.
    const results = [
      ...times(6, game('W1', 'X')),
      ...times(6, game('W2', 'X')),
      ...times(5, game('W3', 'X')),
      game('A', 'B'), game('C', 'A'), game('B', 'C'), game('A', 'X'), game('A', 'X'), game('X', 'A'), game('A', 'X'),
      game('B', 'X'), game('B', 'X'), game('B', 'X'), game('X', 'B'),
      game('C', 'X'), game('C', 'X'), game('X', 'C'), game('C', 'X'),
    ]
    const rows = playoffSeeding(teams, results, field)
    const order = rows.map((r) => r.memberId)
    expect(order.slice(0, 4)).toEqual(['W1', 'W2', 'W3', 'C'])
    expect(order.indexOf('A')).toBeLessThan(order.indexOf('B'))
  })

  it('shows a tie once when two wild cards are then seeded against each other the same way', () => {
    // A and C are both 4-2 and A beat C: that decides the wild cards' order and their seeds alike.
    const results = [
      ...times(6, game('W1', 'X')),
      ...times(6, game('W2', 'X')),
      ...times(5, game('W3', 'X')), game('X', 'W3'),
      game('A', 'C'), ...times(3, game('A', 'X')), ...times(2, game('X', 'A')),
      ...times(4, game('C', 'X')), game('X', 'C'),
    ]
    const rows = playoffSeeding(teams.filter((t) => ['W1', 'A', 'W2', 'C', 'W3'].includes(t.memberId)), results, { ...field, teams: 5 })
    expect(rows.map((r) => r.memberId)).toEqual(['W1', 'W2', 'W3', 'A', 'C'])
    expect(rows.find((r) => r.memberId === 'A')!.tiebreaks.map((t) => [t.context, t.step])).toEqual([['wildCard', 'h2h']])
  })

  it('keeps the rest of a division in the order the title tie gave them', () => {
    // W1, A and B all 3-3. Among the three W1 is 3-1, so it takes the title; A and B are both 1-2,
    // so points for (A's) orders them. B beat A, but their meeting is not a new tie to break.
    const results = [
      game('W1', 'A'), game('A', 'W1'), game('W1', 'B'), game('W1', 'B'), game('B', 'A'),
      game('X', 'W1'), game('X', 'W1'),
      game('A', 'X', 200), game('A', 'X', 200), game('X', 'A'),
      game('B', 'X'), game('B', 'X'), game('X', 'B'),
      ...times(6, game('W2', 'X')),
      ...times(6, game('W3', 'X')),
    ]
    const rows = playoffSeeding(teams.slice(0, 6), results, field)
    const rank = (id: string) => rows.find((r) => r.memberId === id)!.divisionRank
    expect([rank('W1'), rank('A'), rank('B')]).toEqual([1, 2, 3])
  })

  it('breaks a three-way wild-card circle on points for all three, not head to head for the last two', () => {
    // A, C and D (one from each division) all 3-3, and they beat each other in a circle: A beat C,
    // C beat D, D beat A. Points for orders all three: A, D, C. Once A is placed, C's win over D
    // does not reopen it, and when A and D are seeded against each other D's win over A doesn't either.
    const results = [
      ...times(6, game('W1', 'X')),
      ...times(6, game('W2', 'X')),
      ...times(5, game('W3', 'X')), game('X', 'W3'),
      game('A', 'C'), game('C', 'D'), game('D', 'A'),
      game('A', 'X', 300), game('A', 'X', 300), game('X', 'A'), game('X', 'A'),
      game('D', 'X', 200), game('D', 'X', 200), game('X', 'D'), game('X', 'D'),
      game('C', 'X'), game('C', 'X'), game('X', 'C'), game('X', 'C'),
    ]
    const rows = playoffSeeding(teams.filter((t) => t.memberId !== 'B'), results, { ...field, teams: 5 })
    expect(rows.map((r) => r.memberId).slice(2)).toEqual(['W3', 'A', 'D', 'C'])
    for (const id of ['A', 'D', 'C']) {
      const ties = rows.find((r) => r.memberId === id)!.tiebreaks
      expect(ties.map((t) => [t.context, t.step])).toEqual([['wildCard', 'points']])
      expect(ties[0]!.teams.map((t) => t.memberId)).toEqual(['A', 'D', 'C'])
    }
  })
})

describe('playoffSeeding — the draft tiebreaker', () => {
  it('gives a tie level on head to head and points for to the team that picked later in round 1', () => {
    const teams: SeedingTeam[] = [
      { memberId: 'A', draftSlot: 3 },
      { memberId: 'B', draftSlot: 9 },
    ]
    const rows = playoffSeeding(teams, [game('A', 'B', 100, 90), game('B', 'A', 100, 90)])
    expect(rows.map((r) => [r.memberId, step(r)])).toEqual([
      ['B', 'draft'],
      ['A', 'draft'],
    ])
  })
})

describe('playoffSeeding — the working behind each tie', () => {
  it('records who was level, their head-to-head records and points, in the order placed', () => {
    const teams = ['A', 'B', 'C'].map((memberId) => ({ memberId }))
    const results = [
      game('B', 'A', 90, 80), game('A', 'C', 200, 80), game('A', 'C', 200, 80),
      game('C', 'B', 90, 80), game('B', 'C', 90, 80),
      game('A', 'X'), game('X', 'A'), game('X', 'A'),
      game('B', 'X'), game('X', 'B'), game('X', 'B'),
      game('C', 'X'), game('C', 'X'),
    ]
    const [a] = playoffSeeding(teams, results)
    const tie = a!.tiebreaks[0]!
    expect(tie).toMatchObject({ context: 'field', step: 'points', record: { wins: 3, losses: 3, ties: 0 } })
    expect(tie.teams.map((t) => [t.memberId, t.headToHead.wins, t.headToHead.losses])).toEqual([
      ['A', 2, 1],
      ['B', 2, 1],
      ['C', 1, 3],
    ])
    expect(tie.teams[0]!.pointsFor).toBeGreaterThan(tie.teams[1]!.pointsFor)
  })

  it('keeps a division title tie for the teams in it, and the division ranks', () => {
    const teams: SeedingTeam[] = [
      { memberId: 'A', divisionId: 1 },
      { memberId: 'B', divisionId: 1 },
      { memberId: 'C', divisionId: 1 },
    ]
    // A and B 2-1, B won their meeting; C 0-2 is not part of the title tie.
    const rows = playoffSeeding(teams, [game('B', 'A'), game('A', 'C'), game('A', 'X'), game('B', 'C'), game('X', 'B')])
    const byId = new Map(rows.map((r) => [r.memberId, r]))
    expect(byId.get('B')).toMatchObject({ divisionWinner: true, divisionRank: 1 })
    expect(byId.get('A')!.divisionRank).toBe(2)
    expect(byId.get('B')!.tiebreaks.map((t) => [t.context, t.step])).toEqual([['division', 'h2h']])
    expect(byId.get('A')!.tiebreaks.map((t) => [t.context, t.step])).toEqual([['division', 'h2h']])
    expect(byId.get('C')!.tiebreaks).toEqual([])
  })

  it('shows the third division winner the tie that cost it a bye', () => {
    const teams: SeedingTeam[] = [
      { memberId: 'A', divisionId: 1 },
      { memberId: 'C', divisionId: 2 },
      { memberId: 'E', divisionId: 3 },
    ]
    // All three winners 2-1: A beat C, C beat E, E beat A — a circle, so points for decides; E has fewest.
    const rows = playoffSeeding(teams, [game('A', 'C', 130), game('C', 'E', 120), game('E', 'A', 110)])
    const e = rows.find((r) => r.memberId === 'E')!
    expect(e.seed).toBe(3)
    expect(e.tiebreaks.map((t) => t.context)).toContain('divisionWinners')
  })
})

describe('levelOnHeadToHead', () => {
  it('names the tied teams that matched a team head to head', () => {
    const tie = {
      step: 'points' as const,
      record: { wins: 3, losses: 3, ties: 0 },
      teams: [
        { memberId: 'A', step: 'points' as const, headToHead: { wins: 2, losses: 1, ties: 0 }, pointsFor: 900 },
        { memberId: 'B', step: 'points' as const, headToHead: { wins: 2, losses: 1, ties: 0 }, pointsFor: 800 },
        { memberId: 'C', step: 'h2h' as const, headToHead: { wins: 1, losses: 3, ties: 0 }, pointsFor: 950 },
      ],
    }
    expect(levelOnHeadToHead(tie, 'A')).toEqual(['B'])
    expect(levelOnHeadToHead(tie, 'C')).toEqual([])
  })
})
