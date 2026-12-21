// Config layer — identity and the season registry. Sleeper ids live HERE (and in the Sleeper
// normalizers that map them away, src/data/sleeper); nothing downstream of the data layer sees one.

/**
 * A person who has managed an Empire franchise. `id` is THE manager identity everywhere downstream.
 * One person can have more than one Sleeper account, so `sleeperUserIds` is a list.
 *
 * Deliberately no "joined"/"active"/"franchise" fields: all of that is derived from the season data
 * (see selectors/members.ts), never stored, so it can't drift from what actually happened.
 */
export interface Manager {
  id: string
  /** Display name: the Sleeper display name they go by now. */
  name: string
  sleeperUserIds: readonly string[]
}

/** One season of the dynasty: each year Sleeper renews the league under a new league id. */
export interface SeasonEntry {
  year: string
  sleeperLeagueId: string
}
