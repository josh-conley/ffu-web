import { arrayOf, bool, nullable, num, oneOf, recordOf, shape, str, tuple, type Guard } from '@/empire/lib/guard'
import type {
  BracketMatch,
  Draft,
  Game,
  PlayerInfo,
  SeasonData,
  SecondChanceDraft,
  SeasonDrafts,
  SeasonLineups,
  SeasonSummary,
  SeasonTeam,
  SeasonTransactions,
  TeamLineup,
  Transaction,
} from './types'

// The checked shapes of every static file (see src/lib/guard.ts). They mirror types.ts field for
// field; a file that doesn't match is rejected at the boundary rather than half-rendered.

const status = oneOf('pre_draft', 'drafting', 'in_season', 'post_season', 'complete')
const version = oneOf(1)
const record = shape({ wins: num, losses: num, ties: num })

const team: Guard<SeasonTeam> = shape({
  rosterId: num,
  managerId: nullable(str),
  managerSource: oneOf('owner', 'moves', 'draft', 'unregistered', 'vacant'),
  ownerName: nullable(str),
  teamName: nullable(str),
  division: nullable(num),
  record,
  pointsFor: num,
  pointsAgainst: num,
})

const side = shape({ rosterId: num, points: num })

const game: Guard<Game> = shape({
  week: num,
  kind: oneOf('regular', 'playoff', 'consolation'),
  bracket: nullable(shape({ round: num, match: num, place: nullable(num) })),
  sides: tuple(side, side),
})

const bracketSource = nullable(shape({ match: num, outcome: oneOf('winner', 'loser') }))

const bracketMatch: Guard<BracketMatch> = shape({
  round: num,
  match: num,
  rosterIds: tuple(nullable(num), nullable(num)),
  sources: tuple(bracketSource, bracketSource),
  winner: nullable(num),
  loser: nullable(num),
  place: nullable(num),
})

export const assertSeason: Guard<SeasonData> = shape({
  schemaVersion: version,
  year: str,
  status,
  regularSeasonWeeks: num,
  playoffWeeks: arrayOf(num),
  lastFinalWeek: num,
  currentWeek: nullable(num),
  medianGame: bool,
  divisions: arrayOf(shape({ id: num, name: str })),
  starterSlots: arrayOf(str),
  teams: arrayOf(team),
  games: arrayOf(game),
  brackets: shape({ winners: arrayOf(bracketMatch), consolation: arrayOf(bracketMatch) }),
  tradedPicks: arrayOf(shape({ season: str, round: num, originalRosterId: num, ownerRosterId: num })),
})

const lineupPlayer = shape({ playerId: nullable(str), points: num })
const teamLineup: Guard<TeamLineup> = shape({ rosterId: num, starters: arrayOf(lineupPlayer), bench: arrayOf(lineupPlayer) })

export const assertLineups: Guard<SeasonLineups> = shape({
  schemaVersion: version,
  year: str,
  weeks: arrayOf(shape({ week: num, teams: arrayOf(teamLineup) })),
})

const draft: Guard<Draft> = shape({
  id: str,
  year: str,
  kind: oneOf('startup', 'rookie'),
  format: oneOf('snake', 'linear'),
  rounds: num,
  startTime: nullable(num),
  complete: bool,
  teams: arrayOf(shape({ rosterId: num, managerId: nullable(str) })),
  picks: arrayOf(
    shape({
      overall: num,
      round: num,
      pickInRound: num,
      rosterId: num,
      originalRosterId: num,
      player: shape({ id: str, name: str, position: str, nflTeam: nullable(str) }),
    }),
  ),
})

export const assertDrafts: Guard<SeasonDrafts> = shape({ schemaVersion: version, year: str, drafts: arrayOf(draft) })

const transaction: Guard<Transaction> = shape({
  id: str,
  type: oneOf('trade', 'waiver', 'free_agent', 'commissioner'),
  week: num,
  created: num,
  rosterIds: arrayOf(num),
  players: arrayOf(shape({ playerId: str, from: nullable(num), to: nullable(num) })),
  picks: arrayOf(shape({ season: str, round: num, originalRosterId: num, from: num, to: num })),
  faab: arrayOf(shape({ from: num, to: num, amount: num })),
  waiverBid: nullable(num),
})

export const assertTransactions: Guard<SeasonTransactions> = shape({ schemaVersion: version, year: str, transactions: arrayOf(transaction) })

const player: Guard<PlayerInfo> = shape({ name: str, position: str, team: nullable(str) })
export const assertPlayers = recordOf(player)

const summary: Guard<SeasonSummary> = shape({ year: str, status })
export const assertManifest = shape({ schemaVersion: version, seasons: arrayOf(summary) })

const secondChance: Guard<SecondChanceDraft> = shape({
  year: str,
  appliedOn: nullable(str),
  teams: arrayOf(num),
  rounds: num,
  selections: arrayOf(
    shape({
      round: num,
      rosterId: num,
      kind: oneOf('player', 'pick'),
      name: str,
      position: nullable(str),
      playerId: nullable(str),
      pick: nullable(shape({ season: str, round: num, pickInRound: nullable(num), originalRosterId: nullable(num) })),
    }),
  ),
})

export const assertSecondChance = shape({ schemaVersion: version, drafts: arrayOf(secondChance) })
