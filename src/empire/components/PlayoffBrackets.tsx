import type { SeasonData } from '@/empire/data'
import { consolationFormat } from '@/empire/selectors'
import { Bracket } from './Bracket'

/** The losers bracket's name: a toilet bowl from 2026 on, a consolation bracket before. */
const losersBracketTitle = (season: SeasonData) =>
  consolationFormat(season) === 'toilet_bowl' ? 'Toilet Bowl (7th–12th, losers advance)' : 'Consolation bracket (7th–12th)'

/**
 * Both brackets, under a season's standings. The week views don't repeat them: Matchups lists the
 * week's games, as ffu-web's does (Josh 2026-12-23), and the home page has its own bracket.
 */
export function PlayoffBrackets({ season }: { season: SeasonData }) {
  return (
    <div className="space-y-6">
      <Bracket season={season} kind="playoff" title="Playoffs" />
      <Bracket season={season} kind="consolation" title={losersBracketTitle(season)} />
    </div>
  )
}
