import type { CSSProperties } from 'react'
import type { BracketMatch, BracketSource, SeasonData } from '@/empire/data'
import { formatPoints } from '@/empire/lib/format'
import { bracketLabel, consolationFormat, enteredOnBye, matchOutcome, playedBrackets, seeds, teamOf } from '@/empire/selectors'
import { sourceText } from './bracket/sourceText'
import { TeamName } from './TeamName'

interface SlotProps {
  season: SeasonData
  rosterId: number | null
  source: BracketSource | null
  toilet: boolean
  points?: number
  won: boolean | null
  seed?: number
  /** Came into this round on a bye. */
  bye: boolean
}

function Slot({ season, rosterId, source, toilet, points, won, seed, bye }: SlotProps) {
  const tone = won === true ? 'border-accent font-semibold' : won === false ? 'border-transparent text-muted' : 'border-transparent'
  return (
    <div className={`flex items-center justify-between gap-2 border-l-2 pl-2 ${tone}`}>
      <span className="min-w-0 truncate">
        {seed !== undefined && <span className="mr-1.5 font-mono text-[11px] text-muted">#{seed}</span>}
        {rosterId === null ? <span className="italic text-muted">{sourceText(source, toilet)}</span> : <TeamName season={season} team={teamOf(season, rosterId)} bold={false} />}
      </span>
      {bye && <span className="shrink-0 bg-surface-2 px-1 text-[10px] font-bold text-muted">BYE</span>}
      {points !== undefined && <span className="shrink-0 font-mono tabular-nums">{formatPoints(points)}</span>}
    </div>
  )
}

function MatchBox({ season, kind, m }: { season: SeasonData; kind: 'playoff' | 'consolation'; m: BracketMatch }) {
  const { game, gameWinner: winner } = matchOutcome(season, kind, m)
  const toilet = kind === 'consolation' && consolationFormat(season) === 'toilet_bowl'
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
          bye={enteredOnBye(m, i)}
        />
      ))}
    </div>
  )
}

/**
 * A bracket as Sleeper recorded it, a column per round (stacked on a phone, so it never scrolls
 * sideways: it sits on the home page). Each team carries its seed (the bylaws', seeds.ts); a team
 * that skipped a round is tagged BYE where it enters. `currentRound` marks the round being played.
 */
export function Bracket({ season, kind, title, currentRound }: { season: SeasonData; kind: 'playoff' | 'consolation'; title: string; currentRound?: number }) {
  const played = playedBrackets(season)
  const matches = kind === 'playoff' ? played.winners : played.consolation
  if (matches.length === 0) return null
  const rounds = [...new Set(matches.map((m) => m.round))].sort((a, b) => a - b)
  return (
    <section aria-label={title} className="space-y-3">
      <h2 className="text-sm font-bold uppercase tracking-wide text-muted">{title}</h2>
      <div className="grid gap-3 sm:[grid-template-columns:var(--rounds)]" style={{ '--rounds': `repeat(${rounds.length}, minmax(0, 1fr))` } as CSSProperties}>
        {rounds.map((r, i) => (
          <div key={r} className="space-y-3">
            <h3 className={`text-xs font-semibold ${r === currentRound ? 'text-text' : 'text-muted'}`}>
              Round {r} · Week {season.playoffWeeks[i] ?? '?'}
              {r === currentRound && <span className="ml-2 bg-accent px-1.5 py-0.5 text-[10px] font-bold uppercase text-accent-fg">This week</span>}
            </h3>
            {matches
              .filter((m) => m.round === r)
              .map((m) => (
                <MatchBox key={m.match} season={season} kind={kind} m={m} />
              ))}
          </div>
        ))}
      </div>
    </section>
  )
}
