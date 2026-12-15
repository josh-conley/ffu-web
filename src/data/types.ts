// Normalized domain types — the contract the migration emits to and the provider returns.
// One shape for ALL eras (only `era` + metadata differ). No platform IDs, no Raw/Enhanced/
// Legacy triplets, no winner/loser asymmetry — winners, margins, records, high/low, playoff
// records etc. are DERIVED in selectors, never stored (plan "store facts, derive opinions").

import type { Era, Tier } from '@/config/types'

/** Bump on any breaking change to these shapes; every emitted file carries it. */
export const SCHEMA_VERSION = 1

// ── Season results: /public/data/{year}/{tier}.json ────────────────────────────

export interface Division {
  id: number
  name: string
}

export interface TeamRecord {
  wins: number
  losses: number
  ties: number
}

export interface TeamPoints {
  for: number
  against: number
}

export interface SeasonTeam {
  memberId: string
  /** Omitted only when the season has no divisions (all Sleeper years + ESPN Premier 2018–2020 are
   *  backfilled; ESPN National 2018–2020 still has none). */
  divisionId?: number
  /**
   * Regular-season totals as reported by the UPSTREAM provider (Sleeper roster
   * `settings.wins`/`fpts`/`fpts_against`). Stored as FACTS, not derived — Sleeper is the source
   * of truth and the live weekly fetch (from Sept) hands us these aggregates directly, so we
   * mirror them to stay consistent with what owners see on Sleeper. NOTE: Sleeper's season
   * aggregate can differ slightly from the sum of its own weekly matchup scores (45 historical
   * cases, ≤±4 pts; W-L-T always agrees). We use these stored totals for season DISPLAY, and
   * derive game-level stats (UPR inputs, records, H2H, margins, running records) from `games`.
   * The Charter "don't store derived data" rule targets OUR computations, not ingested facts.
   */
  record: TeamRecord
  points: TeamPoints
  /**
   * Final standing after playoffs — the authoritative recorded outcome. In legacy this is
   * `standings[].rank` (verified identical to `playoffResults[].placement` in all data).
   * Absent only for an unfinished, active season.
   *
   * NOTE: the regular-season playoff *seed* is deliberately NOT stored. It's derived on demand
   * (division-leader seeding + H2H tiebreakers) by selectors/playoffSeeding.ts.
   */
  finalPlacement?: number
  /** Optional display label for `finalPlacement` (e.g. "1st"); else derived. */
  placementName?: string
  promoted: boolean
  relegated: boolean
}

/** Which playoff tree a game belongs to. Derived from the legacy `placementType` label. */
export type Bracket = 'championship' | 'consolation' | 'placement'

export interface GameParticipant {
  memberId: string
  score: number
}

/**
 * A FIXTURE: who plays whom in a week. Set when the schedule is drawn — the whole season's pairings
 * exist on Sleeper from before week 1 — and carries no scores, because none have been played.
 *
 * Kept apart from `games` on purpose. A `Game` has scores; a scheduled one does not, and writing
 * 0-0 placeholders into `games` would make every selector count each unplayed fixture as a played
 * tie: records, UPR, H2H and career totals would all be wrong. Nothing is DERIVED from the
 * schedule — it is display-only, for showing a season's remaining matchups.
 */
export interface ScheduledGame {
  week: number
  /** Exactly two members, in Sleeper's roster order for that matchup. */
  memberIds: string[]
}

export interface Game {
  week: number
  isPlayoff: boolean
  /** Exact legacy `placementType` label, preserved verbatim (e.g. "Toilet Bowl Semifinal"). */
  round?: string
  bracket?: Bracket
  /** Exactly two participants; winner/margin/running-records are derived, never stored. */
  participants: GameParticipant[]
}


// ── Lineups: sibling file /public/data/{year}/{tier}.lineups.json (Sleeper era only) ──
// Stored SEPARATELY from season results (not embedded in Game) so Standings/Matchups don't pay the
// size — the lineup modal lazy-loads this file on demand. The same shape will serve live current-
// week data later, so the lineup UI is source-agnostic (static file now, live feed in-season later).

export interface LineupPlayer {
  /** Sleeper player id (team-defense entries are the team abbr, e.g. "BUF"). Resolve name via PlayerMap. */
  playerId: string
  points: number
  /** NFL team that week, season-accurate (from NFLverse weekly rosters); omitted if unresolved. */
  team?: string
}

export interface TeamLineup {
  memberId: string
  /** Starting lineup, one entry per roster slot in Sleeper's order. `null` is a slot the manager
   *  left empty — kept (not dropped) so every player after it stays lined up with their own slot. */
  starters: (LineupPlayer | null)[]
  /** Rostered but not started (didn't count). */
  bench: LineupPlayer[]
  /** On injured reserve (not in `bench`). Live lineups only: Sleeper reports a roster's IR as it is
   *  now, not as it was in a past week, so backfilled seasons have none (their IR sits in `bench`). */
  reserve?: LineupPlayer[]
}

export interface WeekLineups {
  week: number
  /** Every team's lineup that week (a game's lineups = the two teams matching its participants). */
  teams: TeamLineup[]
}

export interface SeasonLineups {
  schemaVersion: number
  tier: Tier
  year: string
  /** Starting roster slots in order (e.g. QB, RB, RB, WR, WR, TE, FLEX, FLEX, DEF) — bench excluded.
   *  Each team's `starters[i]` fills `slots[i]`, so the modal aligns both teams row-by-row. */
  slots: string[]
  weeks: WeekLineups[]
}

// ── Player reference: /public/data/players.json (trimmed to players who appear in any lineup) ──
export interface PlayerRef {
  name: string
  position: string
  team?: string
}
export type PlayerMap = Record<string, PlayerRef>

export interface SeasonData {
  schemaVersion: number
  tier: Tier
  year: string
  era: Era
  platformLeagueId: string
  /** Present only when the season has divisions. */
  divisions?: Division[]
  teams: SeasonTeam[]
  games: Game[]
  /**
   * The season's full fixture list, when the upstream provider publishes one ahead of play. Present
   * for the season in progress (Sleeper has every week's pairings from before week 1) and absent
   * from the backfilled years, where the results ARE the record. Display-only — see ScheduledGame.
   */
  schedule?: ScheduledGame[]
}

// ── Draft: sibling file /public/data/{year}/{tier}.draft.json ───────────────────

export type DraftType = 'snake' | 'auction' | 'linear' | 'unknown'

export interface DraftPlayer {
  id: string
  name: string
  position: string
  nflTeam?: string
  /** NFL team as of the draft year (player→historical-team map); may differ from current. */
  historicalTeam?: string
  college?: string
  age?: number
}

export interface DraftPick {
  overall: number
  round: number
  slot: number
  memberId: string
  player: DraftPlayer
}

export interface DraftData {
  schemaVersion: number
  tier: Tier
  year: string
  draftId: string
  type: DraftType
  rounds: number
  draftOrder: Record<string, number> // memberId -> slot
  picks: DraftPick[]
}

// ── Tournament: /public/data/{year}/tournament.json (a cross-tier knockout overlay) ──
// An FFU-administered, mid-season bracket that pairs teams ACROSS the three tiers. Teams keep
// playing their normal weekly lineups; the tournament just matches them up and eliminates by that
// week's score. So we store only FACTS here — the field of participants and the authored pairings —
// and DERIVE scores/winners/advancement in selectors from each team's home-tier data (Charter:
// "store facts, derive opinions"). Score for a round = the team's score in its tier's game that
// week; box score = that tier's lineups.json for that week.

export interface TournamentParticipant {
  ffuId: string
  /** Home tier — where this team's weekly score + lineup are sourced from. */
  tier: Tier
  /**
   * Bracket seed, 1–36. ASSIGNED by the draw (draft order for the drawing teams; reverse order of
   * selection for the drawn teams), so it is a fact to store, not something derivable. Absent until
   * the draw has been held.
   */
  seed?: number
}

/** One pairing (two ffuIds). Winner/scores are derived, never stored. */
export interface TournamentMatchup {
  a: string
  b: string
}

export interface TournamentRound {
  /** Stable id, e.g. 'r36' | 'r18' | 'r8' | 'r4' | 'final'. */
  key: string
  label: string
  /** NFL week this round is scored on. */
  week: number
  /**
   * When true, the single lowest-scoring winner of the PREVIOUS round is eliminated before this
   * round's pairings are formed (the tournament's one bracket irregularity, e.g. 9 → 8 before the
   * Round of 8). Kept in data so the rule is declared, not hardcoded in the engine.
   */
  dropLowestWinner?: boolean
  /**
   * Re-seed before pairing: rank the round's entrants by their draw seed and pair best v worst,
   * placed in bracket order (for eight: 1v8, 4v5, 2v7, 3v6), so the rounds after it, paired by
   * adjacency, keep the top seeds apart until the final. Needed where the tree breaks — after the
   * lowest-winner drop, any of the nine winners may be the one removed.
   */
  reseed?: boolean
  /**
   * Authored pairings, in BRACKET order: adjacent matchups' winners meet in the next round (the
   * draw writes the opening round seeded this way — see bracketSlots in src/lib/cupDraw.mjs). The
   * opening round is always authored; later rounds normally OMIT this and
   * are computed by the advancement engine (selectors/tournament). Present here only to OVERRIDE
   * the computed pairing when the commissioner sets one explicitly (e.g. a bespoke post-drop seed).
   */
  matchups?: TournamentMatchup[]
}

export interface Tournament {
  schemaVersion: number
  name: string
  year: string
  /**
   * Teams in the field. EMPTY before the draw is held — a season's rounds and weeks are published
   * (and rendered as a bracket outline) well ahead of knowing who plays whom.
   */
  participants: TournamentParticipant[]
  /**
   * Size of the full field this bracket is drawn for. Lets the outline be shaped before the draw;
   * once `participants` is populated it must agree with their count.
   */
  fieldSize: number
  rounds: TournamentRound[]
  /**
   * When the pick'em closes (ISO 8601 instant, normally the opening round's first kickoff). Absent
   * = no pick'em this season: setting it is what exposes the Pick'em tab, and the Worker
   * (workers/pickem) reads this same file to refuse entries after it. One knob, read by both.
   */
  pickemLocksAt?: string
}

// ── Live season: in-memory only, never persisted (src/data/liveSleeper.ts) ─────────────────────
// The season currently in progress, fetched client-side from Sleeper at request time. Deliberately
// NOT a `SeasonData`/`getSeason` result: that contract (+ its validator) assumes a mostly-complete
// season, which every other page/selector relies on. This is an additive, narrower shape used only
// by the home page's "current week" section.

export interface LiveSeasonData {
  tier: Tier
  year: string
  /** Carried alongside so a box-score click can fetch that game's lineups without reaching into config. */
  leagueId: string
  /** The week to show as "this week" (from Sleeper's live NFL state; may be in progress). */
  currentWeek: number
  /** Every franchise fielding a team this season (for a standings table with zero games yet). */
  memberIds: string[]
  /** Weeks 1..currentWeek. The current week's games may carry partial/live scores. */
  games: Game[]
}

/**
 * One team's points in one week, whoever Sleeper paired it with (or no one: a bye). The playoffs are
 * paired by the bylaws' seeds, not by Sleeper's bracket (selectors/playoffBracket.ts), so a team's
 * score is read on its own.
 */
export interface TeamWeekPoints {
  week: number
  memberId: string
  points: number
}

/** Where one NFL game stands this week (src/data/liveNfl.ts) — what a player's live status is read from. */
export type NflGameStatus = 'pre' | 'live' | 'final'

export interface NflGameClock {
  status: NflGameStatus
  /** Share of regulation still to play, 0–1: 1 before kickoff, 0 once over (overtime counts as 0). */
  remaining: number
  home: string
  away: string
  /** Kickoff, epoch ms — absent if Sleeper didn't send one. */
  kickoff?: number
  /** Live games only: the quarter (5+ = overtime) and time left in it, "MM:SS", as far as reported. */
  quarter?: number
  clock?: string
}

/** One player's projected stat line for a week, and the NFL team they're on that week. */
export interface PlayerProjection {
  team?: string
  /** Raw projected stats (pass_yd, rec, …), scored per league by selectors/liveProjection.ts. */
  stats: Record<string, number>
  /** Who the player is, as the feed names them: covers this season's new players, whom the static
   *  players.json only learns once they appear in a completed week. */
  player?: PlayerRef
}

/**
 * Who is signed up for one tier of an upcoming/in-progress season (src/data/liveRosters.ts).
 * Narrower than LiveSeasonData on purpose: this is available the moment the leagues exist on
 * Sleeper (pre-draft, no games), which is exactly when the home page wants to show it.
 */
export interface LeagueRosterSummary {
  tier: Tier
  year: string
  leagueId: string
  /** Franchises claimed by a manager AND present in the member registry, in Sleeper roster order. */
  memberIds: string[]
  /** Rosters with a manager attached — may exceed memberIds.length if someone isn't in config yet. */
  claimed: number
  /** League size (claimed + still-open slots). */
  totalRosters: number
}

/**
 * When one tier's upcoming draft is scheduled (src/data/liveDrafts.ts). Like LeagueRosterSummary
 * this is readable as soon as the league exists on Sleeper — the draft object is created with the
 * league, before a date is set.
 */
export interface DraftSchedule {
  tier: Tier
  year: string
  /** Epoch ms of the first pick, or null when the commissioner hasn't set a date yet. */
  startTime: number | null
  /** Sleeper's draft status: 'pre_draft' | 'drafting' | 'complete' (kept as-is, it's their vocabulary). */
  status: string
}

/** One position in the draft order. */
export interface DraftOrderSlot {
  /** 1-based round-1 pick position; a snake draft reverses it every even round. */
  slot: number
  /** Registry member holding the slot — undefined when that Sleeper account isn't in members.ts yet. */
  ffuId?: string
}

/**
 * A live season's draft ORDER, read from Sleeper before (or during) the draft. Distinct from
 * `DraftData`, which is the completed, backfilled draft with every pick: here there are no picks
 * yet, only who drafts where.
 */
export interface LiveDraftOrder {
  tier: Tier
  year: string
  /** Sleeper draft id — the handle for polling picks once the draft is under way. */
  draftId: string | null
  status: string
  startTime: number | null
  /** Rounds the draft is configured for — Sleeper's `settings.rounds`. */
  rounds: number
  /** Slots in order, 1 → n. Empty when the commissioner hasn't set an order yet. */
  slots: DraftOrderSlot[]
  /** Slot-holders not yet in the member registry (kept in `slots` with no ffuId, so order is intact). */
  unregistered: number
}

// ── ADP snapshot: /public/data/{year}/adp.json ──────────────────────────────────
// Sleeper's half-PPR ADP as it stood around draft time. A SNAPSHOT, not a live read: ADP is a
// market that keeps moving after the drafts are over, and what the comparison page needs is the
// board the drafts were actually made against. `capturedAt` says when it was true.

export interface AdpSnapshot {
  schemaVersion: number
  year: string
  source: string
  /** Scoring the ADP is for — `half_ppr`, matching the leagues' `scoring_settings.rec` of 0.5. */
  format: string
  /** YYYY-MM-DD the snapshot was taken. */
  capturedAt: string
  /** Sleeper player id → average draft position. */
  adp: Record<string, number>
}

// ── Manifest: /public/data/seasons.json ─────────────────────────────────────────

export interface SeasonSummary {
  tier: Tier
  year: string
  era: Era
  hasDivisions: boolean
  hasDraft: boolean
  hasLineups: boolean
  /**
   * Whether any games have been played. A season's file is written when its leagues are created on
   * Sleeper — months before week 1 — so being in the manifest no longer implies being playable.
   * Absent on every migrated row, which is why undefined reads as TRUE: every backfilled season was
   * played. Only the in-progress season ever sets it false, and only until its first week finishes.
   */
  hasGames?: boolean
  /** Whether a fixture list is published for the season (upcoming matchups can be shown). */
  hasSchedule?: boolean
}

export interface SeasonManifest {
  schemaVersion: number
  seasons: SeasonSummary[]
}
