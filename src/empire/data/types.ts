// The domain model: what the data layer hands to everything above it. Source-agnostic: the synced
// static files and the live Sleeper reads both produce exactly these shapes (src/data/sleeper is
// the one place Sleeper's own shapes are mapped to them). No Sleeper ids appear here: a team is
// its roster slot (`rosterId`, stable for the life of the dynasty) and a person is a `managerId`.
//
// Only FACTS are stored. Anything that is our own notion (standings order, head-to-head and
// median records, final places, tenures, records) is derived in src/selectors, never written down.

/** Sleeper's season lifecycle, as Sleeper reports it. */
export type SeasonStatus = 'pre_draft' | 'drafting' | 'in_season' | 'post_season' | 'complete'

export interface Division {
  id: number
  name: string
}

export interface TeamRecord {
  wins: number
  losses: number
  ties: number
}

/**
 * How a team-season's manager is known. `owner`: Sleeper lists them as the roster's owner.
 * `moves`: Sleeper no longer does (they left the league), so it's whoever made the roster's
 * waiver and free-agent moves that season. `draft`: no moves either, so whoever made its draft
 * picks. `unregistered`: a live-season owner not yet in config/managers.ts (shown by `ownerName`).
 * `vacant`: nobody, by any of those.
 */
export type ManagerSource = 'owner' | 'moves' | 'draft' | 'unregistered' | 'vacant'

export interface SeasonTeam {
  rosterId: number
  /** Null when vacant or unregistered. */
  managerId: string | null
  managerSource: ManagerSource
  /** The owner's Sleeper display name that season; null when Sleeper lists no owner. */
  ownerName: string | null
  /** The team name the manager set; null when they never set one (Sleeper then shows their name). */
  teamName: string | null
  division: number | null
  /**
   * Sleeper's own totals, stored as facts. With the median game on, each regular-season week
   * counts twice (the head-to-head game plus one against the league median), so 14 weeks make 28
   * results. Points can differ by a few from summing the games (later stat corrections).
   */
  record: TeamRecord
  pointsFor: number
  pointsAgainst: number
}

/** `playoff`: the winners bracket. `consolation`: the losers bracket (places 7-12; winners advance). */
export type GameKind = 'regular' | 'playoff' | 'consolation'

export interface GameSide {
  rosterId: number
  points: number
}

export interface BracketRef {
  round: number
  match: number
  /** The place this game decides (1 = the final, 3 = third-place game, ...); null for earlier rounds. */
  place: number | null
}

export interface Game {
  week: number
  kind: GameKind
  /** Playoff and consolation games only. */
  bracket: BracketRef | null
  sides: [GameSide, GameSide]
}

/** Where a bracket slot's team comes from: the winner or loser of an earlier match. */
export interface BracketSource {
  match: number
  outcome: 'winner' | 'loser'
}

export interface BracketMatch {
  round: number
  match: number
  /** Null until the team is known. */
  rosterIds: [number | null, number | null]
  sources: [BracketSource | null, BracketSource | null]
  winner: number | null
  loser: number | null
  place: number | null
}

export interface SeasonData {
  schemaVersion: 1
  year: string
  status: SeasonStatus
  /** The last week of the regular season. */
  regularSeasonWeeks: number
  /** The weeks the playoff rounds are played in, in order. */
  playoffWeeks: number[]
  /** The latest week whose scores are final; 0 before the first one is. */
  lastFinalWeek: number
  /** The week being played now, or null outside the season. */
  currentWeek: number | null
  /** Whether each regular-season week also scores a game against the league median. */
  medianGame: boolean
  divisions: Division[]
  /** The starting lineup's slots, in order: QB, RB, ..., SUPER_FLEX. */
  starterSlots: string[]
  teams: SeasonTeam[]
  /** Every game played or scheduled so far, all weeks, in week order. */
  games: Game[]
  brackets: { winners: BracketMatch[]; consolation: BracketMatch[] }
  /**
   * Future draft picks held by a team other than their original one, as Sleeper has them: for the
   * live season, now; for a finished one, as its league ended. Any pick not listed is its own team's.
   */
  tradedPicks: HeldPick[]
}

export interface HeldPick {
  season: string
  round: number
  originalRosterId: number
  ownerRosterId: number
}

/** A player in a lineup: `playerId` null for a starting slot left empty. */
export interface LineupPlayer {
  playerId: string | null
  points: number
}

/**
 * A team's week: its starters slot by slot (aligned with SeasonData.starterSlots) and everyone else
 * on the roster that week (taxi squad and IR included), which together are the week's roster.
 */
export interface TeamLineup {
  rosterId: number
  starters: LineupPlayer[]
  bench: LineupPlayer[]
}

export interface WeekLineups {
  week: number
  teams: TeamLineup[]
}

export interface SeasonLineups {
  schemaVersion: 1
  year: string
  weeks: WeekLineups[]
}

export interface DraftPlayer {
  id: string
  name: string
  position: string
  /** NFL team at the time of the draft, when Sleeper recorded one. */
  nflTeam: string | null
}

export interface DraftPick {
  overall: number
  round: number
  /** Pick within the round. */
  pickInRound: number
  /** The team that made the pick. */
  rosterId: number
  /** The team the pick originally belonged to; differs from rosterId when it was traded. */
  originalRosterId: number
  player: DraftPlayer
}

/** A team in a draft, and who ran it at the time (the person who made most of its picks). */
export interface DraftTeam {
  rosterId: number
  managerId: string | null
}

export type DraftKind = 'startup' | 'rookie'

export interface Draft {
  id: string
  year: string
  kind: DraftKind
  format: 'snake' | 'linear'
  rounds: number
  /** Epoch ms; null when Sleeper has no start time. */
  startTime: number | null
  complete: boolean
  teams: DraftTeam[]
  picks: DraftPick[]
}

export interface SeasonDrafts {
  schemaVersion: 1
  year: string
  drafts: Draft[]
}

export type TransactionType = 'trade' | 'waiver' | 'free_agent' | 'commissioner'

/** A player changing hands. `from` null: signed from free agency. `to` null: released. */
export interface PlayerMove {
  playerId: string
  from: number | null
  to: number | null
}

/** A future draft pick changing hands (trades only). */
export interface PickMove {
  season: string
  round: number
  originalRosterId: number
  from: number
  to: number
}

/** Waiver budget (FAAB) sent in a trade. */
export interface FaabMove {
  from: number
  to: number
  amount: number
}

export interface Transaction {
  id: string
  type: TransactionType
  /** The league week it's filed under. Offseason moves are filed under week 1: see `created`. */
  week: number
  /** Epoch ms. */
  created: number
  rosterIds: number[]
  players: PlayerMove[]
  picks: PickMove[]
  faab: FaabMove[]
  /** A successful waiver claim's winning bid; null otherwise. */
  waiverBid: number | null
}

export interface SeasonTransactions {
  schemaVersion: 1
  year: string
  /** Completed transactions only (failed waiver claims are dropped), newest first. */
  transactions: Transaction[]
}

export interface PlayerInfo {
  name: string
  position: string
  /** Current NFL team per Sleeper's player database; null for free agents and retirees. */
  team: string | null
}

export type PlayerMap = Record<string, PlayerInfo>

export interface SeasonSummary {
  year: string
  status: SeasonStatus
}

/**
 * A second-chance draft: when new members replace old ones, the departing rosters (and those of any
 * existing members who opt in) go into a pool of players and draft picks that the participants
 * redraft, in Google Sheets, before the commissioner applies the result in Sleeper. League-supplied
 * (public/data/second-chance.json), not from Sleeper. The sheets keep each team's selections round
 * by round, not the order within a round.
 */
export interface SecondChanceSelection {
  round: number
  rosterId: number
  kind: 'player' | 'pick'
  /** A player's name (Sleeper's), or a pick as the sheet wrote it ("2026 1.01 / Austin-SBK"). */
  name: string
  position: string | null
  /** The player's Sleeper id; null for a pick. */
  playerId: string | null
  /** A pick, read from the sheet's wording; null for a player. */
  pick: SecondChancePick | null
}

/**
 * A pool pick: its draft, round and (when the sheet gave one) slot, and whose pick it originally was
 * (from the sheet, or from the draft itself once held). Null where the sheets don't say.
 */
export interface SecondChancePick {
  season: string
  round: number
  pickInRound: number | null
  originalRosterId: number | null
}

export interface SecondChanceDraft {
  /** The season it came before. */
  year: string
  /** The day the commissioner applied it in Sleeper (YYYY-MM-DD). */
  appliedOn: string | null
  /** The participating rosters. */
  teams: number[]
  rounds: number
  selections: SecondChanceSelection[]
}

export interface SecondChanceDrafts {
  schemaVersion: 1
  drafts: SecondChanceDraft[]
}
