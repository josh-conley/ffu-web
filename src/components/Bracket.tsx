import type { BracketMatch, BracketSource, Game, SeasonData } from '@/data'
import { formatPoints, ordinal } from '@/lib/format'
import { gameLabel, playoffTeams, teamOf } from '@/selectors'
import { TeamName } from './TeamName'

/** The game a bracket match was played as, once it has been. */
function gameFor(season: SeasonData, kind: Game['kind'], m: BracketMatch): Game | undefined {
  return season.games.find((g) => g.kind === kind && g.bracket?.round === m.round && g.bracket.match === m.match)
}

const sourceText = (s: BracketSource | null) => (s ? `${s.outcome === 'winner' ? 'Winner' : 'Loser'} of match ${s.match}` : 'TBD')

function Slot({ season, rosterId, source, points, won }: { season: SeasonData; rosterId: number | null; source: BracketSource | null; points?: number; won: boolean | null }) {
  const tone = won === true ? 'border-accent font-semibold' : won === false ? 'border-transparent text-muted' : 'border-transparent'
  return (
    <div className={`flex items-center justify-between gap-2 border-l-2 pl-2 ${tone}`}>
      <span className="min-w-0 truncate">{rosterId === null ? <span className="italic text-muted">{sourceText(source)}</span> : <TeamName season={season} team={teamOf(season, rosterId)} bold={false} />}</span>
      {points !== undefined && <span className="shrink-0 font-mono tabular-nums">{formatPoints(points)}</span>}
    </div>
  )
}

function matchTitle(season: SeasonData, kind: Game['kind'], m: BracketMatch, game: Game | undefined): string {
  if (game) return gameLabel(season, game) ?? ''
  const offset = kind === 'playoff' ? 0 : playoffTeams(season).size
  if (m.place === 1 && kind === 'playoff') return 'Championship'
  return m.place !== null ? `${ordinal(offset + m.place)} place` : `Match ${m.match}`
}

function MatchBox({ season, kind, m }: { season: SeasonData; kind: Game['kind']; m: BracketMatch }) {
  const game = gameFor(season, kind, m)
  const pointsOf = (rosterId: number | null) => game?.sides.find((s) => s.rosterId === rosterId)?.points
  const wonOf = (rosterId: number | null) => (m.winner === null || rosterId === null ? null : m.winner === rosterId)
  const title = matchTitle(season, kind, m, game)
  return (
    <div className="border border-border bg-surface p-2.5 text-sm shadow-sm">
      <div className={`mb-1.5 text-[11px] font-bold uppercase tracking-wide ${m.place === 1 && kind === 'playoff' ? 'text-notable' : 'text-muted'}`}>
        <span className="mr-1 font-mono">#{m.match}</span> {title}
      </div>
      {m.rosterIds.map((rosterId, i) => (
        <Slot key={i} season={season} rosterId={rosterId} source={m.sources[i] ?? null} points={pointsOf(rosterId)} won={wonOf(rosterId)} />
      ))}
    </div>
  )
}

/**
 * A bracket as Sleeper recorded it, one column per round. Teams with a bye enter in round 2.
 * Seeds aren't shown: Sleeper doesn't store them (see DECISIONS 2026-12-21).
 */
export function Bracket({ season, kind, title }: { season: SeasonData; kind: 'playoff' | 'consolation'; title: string }) {
  const matches = kind === 'playoff' ? season.brackets.winners : season.brackets.consolation
  if (matches.length === 0) return null
  const rounds = [...new Set(matches.map((m) => m.round))].sort((a, b) => a - b)
  return (
    <section aria-label={title} className="space-y-3">
      <h2 className="text-sm font-bold uppercase tracking-wide text-muted">{title}</h2>
      <div className="overflow-x-auto">
        <div className="grid min-w-[42rem] gap-3" style={{ gridTemplateColumns: `repeat(${rounds.length}, minmax(0, 1fr))` }}>
          {rounds.map((r, i) => (
            <div key={r} className="space-y-3">
              <h3 className="text-xs font-semibold text-muted">
                Round {r} · Week {season.playoffWeeks[i] ?? '?'}
              </h3>
              {matches
                .filter((m) => m.round === r)
                .map((m) => (
                  <MatchBox key={m.match} season={season} kind={kind} m={m} />
                ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
