// Sleeper's public v1 API, as much of it as this site reads. https://docs.sleeper.com
// These shapes never leave src/data/sleeper: the normalizers beside this file map them to the
// domain model (src/data/types.ts).

export interface RawLeague {
  league_id: string
  season: string
  status: string
  previous_league_id: string | null
  roster_positions: string[]
  settings: {
    playoff_week_start: number
    playoff_teams?: number
    league_average_match?: number
    divisions?: number
    /** The league's current week. */
    leg?: number
    /** The latest week with final scores. */
    last_scored_leg?: number
  }
  metadata?: Record<string, string> | null
}

export interface RawUser {
  user_id: string
  display_name: string
  metadata?: { team_name?: string } | null
}

export interface RawRoster {
  roster_id: number
  owner_id: string | null
  settings: {
    wins?: number
    losses?: number
    ties?: number
    fpts?: number
    fpts_decimal?: number
    fpts_against?: number
    fpts_against_decimal?: number
    division?: number
  }
}

export interface RawMatchup {
  roster_id: number
  matchup_id: number | null
  points: number | null
  /** A commissioner's score override, when one was made. */
  custom_points?: number | null
  /** Starting slots in order; '0' marks an empty slot. */
  starters: string[] | null
  starters_points?: number[] | null
  players: string[] | null
  players_points?: Record<string, number> | null
}

export interface RawBracketMatch {
  r: number
  m: number
  t1: number | null
  t2: number | null
  w: number | null
  l: number | null
  p?: number | null
  t1_from?: { w?: number; l?: number } | null
  t2_from?: { w?: number; l?: number } | null
}

export interface RawDraft {
  draft_id: string
  season: string
  type: string
  status: string
  start_time: number | null
  settings: { rounds: number; teams?: number }
  /** Draft slot (as a string key) to roster id. */
  slot_to_roster_id?: Record<string, number | null> | null
}

export interface RawDraftPick {
  round: number
  pick_no: number
  draft_slot: number
  roster_id: number
  player_id: string
  picked_by: string
  metadata: {
    first_name?: string
    last_name?: string
    position?: string
    team?: string
  }
}

export interface RawTradedPick {
  season: string
  round: number
  roster_id: number
  owner_id: number
  previous_owner_id: number
}

export interface RawTransaction {
  transaction_id: string
  type: string
  status: string
  leg: number
  created: number
  creator: string
  roster_ids: number[]
  adds: Record<string, number> | null
  drops: Record<string, number> | null
  draft_picks?: RawTradedPick[] | null
  waiver_budget?: { sender: number; receiver: number; amount: number }[] | null
  settings?: { waiver_bid?: number } | null
}

export interface RawPlayer {
  first_name?: string
  last_name?: string
  full_name?: string
  position?: string | null
  team?: string | null
}

/** One season's worth of Sleeper reads, everything the season normalizer needs. */
export interface RawSeason {
  league: RawLeague
  users: RawUser[]
  rosters: RawRoster[]
  /** Index = week; index 0 unused. */
  matchups: RawMatchup[][]
  winners: RawBracketMatch[]
  losers: RawBracketMatch[]
  /** Every future pick that isn't with its original team, and who holds it (Sleeper's current state). */
  tradedPicks: RawTradedPick[]
  /**
   * Evidence for recovering who ran a roster Sleeper no longer lists an owner for (see
   * managers.ts). Only needed when some roster has no owner; empty otherwise.
   */
  transactions: RawTransaction[]
  draftPicks: RawDraftPick[]
  /**
   * Sleeper's season-wide week (`/state/nfl` leg), for a league in season; null otherwise. A league's
   * own week lags it by a day or so at each rollover.
   */
  nflWeek: number | null
}
