import type { BracketMatch, BracketSource, Game, SeasonData } from '@/data'
import { formatPoints } from '@/lib/format'
import { bracketLabel, consolationFormat, seeds, teamOf } from '@/selectors'
import { TeamName } from './TeamName'

/** The game a bracket match was played as, once it has been. */
function gameFor(season: SeasonData, kind: Game['kind'], m: BracketMatch): Game | undefined {
  return season.games.find((g) => g.kind === kind && g.bracket?.round === m.round && g.bracket.match === m.match)
}

/**
 * Where an undecided slot's team comes from. Sleeper's "winner" of a match is the team that moves
 * on, which in a toilet bowl is the one that LOST the game, so it's named for the game's result.
 */
function sourceText(s: BracketSource | null, toilet: boolean): string {
  if (!s) return 'TBD'
  const advanced = s.outcome === 'winner'
  return `${advanced !== toilet ? 'Winner' : 'Loser'} of match ${s.match}`
}

interface SlotProps {
  season: SeasonData
  rosterId: number | null
  source: BracketSource | null
  toilet: boolean
  points?: number
  won: boolean | null
  seed?: number
}

function Slot({ season, rosterId, source, toilet, points, won, seed }: SlotProps) {
  const tone = won === true ? 'border-accent font-semibold' : won === false ? 'border-transparent text-muted' : 'border-transparent'
  return (
    <div className={`flex items-center justify-between gap-2 border-l-2 pl-2 ${tone}`}>
      <span className="min-w-0 truncate">
        {seed !== undefined && <span className="mr-1.5 font-mono text-[11px] text-muted">#{seed}</span>}
        {rosterId === null ? <span className="italic text-muted">{sourceText(source, toilet)}</span> : <TeamName season={season} team={teamOf(season, rosterId)} bold={false} />}
      </span>
      {points !== undefined && <span className="shrink-0 font-mono tabular-nums">{formatPoints(points)}</span>}
    </div>
  )
}

/** Who won the match's game: the higher score (a toilet bowl's advancing team lost it), else Sleeper's call on a tie. */
function gameWinner(game: Game | undefined, m: BracketMatch, toilet: boolean): number | null {
  const [a, b] = game?.sides ?? []
  if (m.winner === null || !a || !b) return null
  if (a.points !== b.points) return a.points > b.points ? a.rosterId : b.rosterId
  return toilet ? m.loser : m.winner
}

function MatchBox({ season, kind, m }: { season: SeasonData; kind: 'playoff' | 'consolation'; m: BracketMatch }) {
  const game = gameFor(season, kind, m)
  const toilet = kind === 'consolation' && consolationFormat(season) === 'toilet_bowl'
  const winner = gameWinner(game, m, toilet)
  const seedOf = seeds(season)
  const title = bracketLabel(season, kind, m.round, m.place)
  return (
    <div className="border border-border bg-surface p-2.5 text-sm shadow-sm">
      <div className={`mb-1.5 text-[11px] font-bold uppercase tracking-wide ${m.place === 1 && kind === 'playoff' ? 'text-notable' : 'text-muted'}`}>
        <span className="mr-1 font-mono font-normal normal-case">M{m.match}</span> {title}
      </div>
      {m.rosterIds.map((rosterId, i) => (
        <Slot
          key={i}
          season={season}
          rosterId={rosterId}
          source={m.sources[i] ?? null}
          toilet={toilet}
          points={game?.sides.find((s) => s.rosterId === rosterId)?.points}
          won={winner === null || rosterId === null ? null : winner === rosterId}
          seed={rosterId === null ? undefined : seedOf.get(rosterId)}
        />
      ))}
    </div>
  )
}

/**
 * A bracket as Sleeper recorded it, one column per round. Teams with a bye enter in round 2.
 * Each team carries its seed (the bylaws', seeds.ts).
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
