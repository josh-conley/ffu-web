import type { SeasonData, SeasonTeam } from '@/empire/data/types'
import { winPct } from './records'

// Playoff seeding, per the league bylaws (2024 and 2026 text; the sync checks every season against
// Sleeper's own brackets, and 2019-2026 all match, so the rule has held throughout):
//   - the top 2 division champions are seeds 1 and 2 (the byes);
//   - the other division champions and the best remaining records fill out the playoff field
//     (6 teams), seeded by record;
//   - everyone else is seeded 7-12 by record.
// Records are Sleeper's W-L (median games included); ties go to points for, Sleeper's own
// tiebreaker, which every season's brackets bear out.

/** Seeds with a first-round bye: the top two division champions. */
const BYE_SEEDS = 2
/** The playoff field when the season has no bracket yet to count it from. */
const DEFAULT_FIELD = 6

/** Better record first, then more points. */
export const byRecord = (a: SeasonTeam, b: SeasonTeam) => winPct(b.record) - winPct(a.record) || b.pointsFor - a.pointsFor

/** Each division's leader, best first. With no divisions, nobody is a division champion. */
function divisionChampions(teams: readonly SeasonTeam[]): SeasonTeam[] {
  const byDivision = new Map<number, SeasonTeam[]>()
  for (const t of teams) if (t.division !== null) byDivision.set(t.division, [...(byDivision.get(t.division) ?? []), t])
  return [...byDivision.values()].map((list) => [...list].sort(byRecord)[0]!).sort(byRecord)
}

/** How many teams make the playoffs: the winners bracket's, once drawn. */
function fieldSize(season: SeasonData): number {
  const inBracket = new Set(season.brackets.winners.flatMap((m) => m.rosterIds.filter((id) => id !== null)))
  return inBracket.size || DEFAULT_FIELD
}

/**
 * Every team's seed, 1-12, by the bylaws, on the records so far. Mid-season that's "if the season
 * ended today"; once the regular season is final, it's the playoff seeding.
 */
export function seeds(season: SeasonData): Map<number, number> {
  const champions = divisionChampions(season.teams)
  const byes = champions.slice(0, BYE_SEEDS)
  const guaranteed = champions.slice(BYE_SEEDS)
  const rest = season.teams.filter((t) => !byes.includes(t) && !guaranteed.includes(t)).sort(byRecord)
  const openSpots = Math.max(0, fieldSize(season) - byes.length - guaranteed.length)
  const field = [...guaranteed, ...rest.slice(0, openSpots)].sort(byRecord)
  const outside = rest.slice(openSpots)
  return new Map([...byes, ...field, ...outside].map((t, i) => [t.rosterId, i + 1]))
}

export type ConsolationFormat = 'consolation' | 'toilet_bowl'

/**
 * How the losers bracket ran. A consolation bracket (2019-25) plays for 7th: its best teams get the
 * byes and winners advance. A toilet bowl (2026 on, per the bylaws) plays to avoid 12th: its worst
 * teams get the byes and losers advance. Sleeper stores the bracket either way without saying
 * which, so it's read from who got the byes. Null before the bracket is drawn.
 */
export function consolationFormat(season: SeasonData): ConsolationFormat | null {
  const byes = season.brackets.consolation.filter((m) => m.round === 2).flatMap((m) => m.rosterIds.filter((id, i) => id !== null && m.sources[i] === null))
  if (byes.length === 0) return null
  const seedOf = seeds(season)
  const worst = season.teams.length
  return byes.every((id) => (seedOf.get(id!) ?? 0) > worst - byes.length) ? 'toilet_bowl' : 'consolation'
}
