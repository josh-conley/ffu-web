/**
 * Team names Sleeper doesn't have, supplied by the league: year → roster → name. Sleeper loses a
 * team's name when its manager leaves (it unlinks them from past seasons, 2019's four departures),
 * and has none for a season where the manager never set one. A name Sleeper does have always wins.
 */
export const LEAGUE_TEAM_NAMES: Readonly<Record<string, Readonly<Record<number, string>>>> = {
  // DaKoons86: the same name he uses now (Josh, 2026-12-21).
  '2019': { 7: 'Professional Fun Raisers' },
}
