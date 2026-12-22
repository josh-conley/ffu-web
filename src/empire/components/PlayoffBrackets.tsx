import type { SeasonData } from '@/empire/data'
import { byeTeams, consolationFormat, playedBrackets, rosterName, seeds } from '@/empire/selectors'
import { Bracket } from './Bracket'

/** The losers bracket's name: a toilet bowl from 2026 on, a consolation bracket before. */
const losersBracketTitle = (season: SeasonData) =>
  consolationFormat(season) === 'toilet_bowl' ? 'Toilet Bowl (7th–12th, losers advance)' : 'Consolation bracket (7th–12th)'

/** This round's byes, both brackets, with seeds: "Playoffs #1 Pressthecot, #2 Jacamart · Toilet Bowl ...". */
function Byes({ season, round }: { season: SeasonData; round: number }) {
  const seedOf = seeds(season)
  const groups = [
    { label: 'Playoffs', ids: byeTeams(playedBrackets(season).winners, round) },
    { label: consolationFormat(season) === 'toilet_bowl' ? 'Toilet Bowl' : 'Consolation', ids: byeTeams(playedBrackets(season).consolation, round) },
  ].filter((g) => g.ids.length > 0)
  if (groups.length === 0) return null
  return (
    <p className="text-sm">
      <span className="font-semibold">Byes this week:</span>{' '}
      {groups.map((g, i) => (
        <span key={g.label}>
          {i > 0 && <span className="text-muted"> · </span>}
          <span className="text-muted">{g.label}</span> {[...g.ids]
            .sort((a, b) => (seedOf.get(a) ?? 0) - (seedOf.get(b) ?? 0))
            .map((id) => `#${seedOf.get(id)} ${rosterName(season, id)}`)
            .join(', ')}
        </span>
      ))}
    </p>
  )
}

/**
 * Both brackets. Given a playoff week, it also names that round's byes and marks the round, for the
 * week views (home page and Matchups), where it stands in for a list of who isn't playing.
 */
export function PlayoffBrackets({ season, week }: { season: SeasonData; week?: number }) {
  const round = week === undefined ? undefined : season.playoffWeeks.indexOf(week) + 1 || undefined
  return (
    <div className="space-y-6">
      {round !== undefined && <Byes season={season} round={round} />}
      <Bracket season={season} kind="playoff" title="Playoffs" currentRound={round} />
      <Bracket season={season} kind="consolation" title={losersBracketTitle(season)} currentRound={round} />
    </div>
  )
}
