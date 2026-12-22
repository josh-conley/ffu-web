import type { ReactNode } from 'react'
import type { BracketMatch, Game, SeasonData } from '@/data'
import { bracketLabel, bracketTree, playedBrackets } from '@/selectors'
import { TreeMatch } from './TreeMatch'

/** Straight lines from each match to the one beside it in the next round (2 into 2). */
function Straight() {
  return (
    <div aria-hidden className="hidden flex-col justify-around md:flex">
      <div className="h-0.5 bg-border" />
      <div className="h-0.5 bg-border" />
    </div>
  )
}

/** The bracket's join: two matches (at a quarter and three quarters of the height) into one. */
function Join() {
  return (
    <div aria-hidden className="relative hidden md:block">
      <div className="absolute bottom-1/4 left-0 top-1/4 w-1/2 border-y-2 border-r-2 border-border" />
      <div className="absolute left-1/2 right-0 top-1/2 h-0.5 bg-border" />
    </div>
  )
}

/** A round's name from its main matches: "Semifinals" over two semifinals, "Championship" over one. */
function roundName(season: SeasonData, kind: 'playoff' | 'consolation', round: number, matches: readonly BracketMatch[]): string {
  const first = matches[0]
  if (!first) return `Round ${round}`
  const label = bracketLabel(season, kind, round, first.place)
  return matches.length > 1 && label.endsWith('final') ? `${label}s` : label
}

/** A round's header: its name and its week; this week's in the accent. */
function RoundHead({ season, kind, round, matches, current }: { season: SeasonData; kind: 'playoff' | 'consolation'; round: number; matches: readonly BracketMatch[]; current: boolean }) {
  return (
    <p className={`text-xs font-bold uppercase tracking-wide ${current ? 'text-text' : 'text-muted'}`}>
      {roundName(season, kind, round, matches)} · Week {season.playoffWeeks[round - 1] ?? '?'}
      {current && <span className="ml-2 bg-accent px-1.5 py-0.5 text-[10px] text-accent-fg">This week</span>}
    </p>
  )
}

/**
 * A bracket as a tree: rounds left to right, joined by connector lines on a wide screen (when it's
 * the league's 2-2-1 shape), stacked round by round on a phone. Placement games sit below it.
 */
export function BracketTree({ season, kind, title, icon, onOpen }: { season: SeasonData; kind: 'playoff' | 'consolation'; title: string; icon?: ReactNode; onOpen: (game: Game) => void }) {
  const played = playedBrackets(season)
  const tree = bracketTree(kind === 'playoff' ? played.winners : played.consolation)
  if (tree.rounds.length === 0) return null
  const currentRound = season.currentWeek === null ? 0 : season.playoffWeeks.indexOf(season.currentWeek) + 1
  const column = (matches: BracketMatch[], round: number) => (
    <div key={round} className="space-y-3 md:flex md:flex-col md:justify-around md:space-y-0 md:gap-4">
      <div className="md:hidden">
        <RoundHead season={season} kind={kind} round={round} matches={matches} current={round === currentRound} />
      </div>
      {matches.map((m) => (
        <TreeMatch key={m.match} season={season} kind={kind} m={m} current={round === currentRound} onOpen={onOpen} />
      ))}
    </div>
  )
  const [r1 = [], r2 = [], r3 = []] = tree.rounds
  const connected = tree.standardShape
  const grid = connected ? 'md:grid-cols-[minmax(0,1fr)_1.5rem_minmax(0,1fr)_1.5rem_minmax(0,1fr)]' : ''
  return (
    <section aria-label={title} className="space-y-3">
      <h3 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide">
        {icon}
        {title}
      </h3>
      {connected ? (
        <div className={`grid gap-y-6 md:gap-y-2 ${grid}`}>
          {[1, 2, 3].map((round, i) => (
            <div key={`h${round}`} className={`hidden md:block ${i === 0 ? 'md:col-start-1' : i === 1 ? 'md:col-start-3' : 'md:col-start-5'}`}>
              <RoundHead season={season} kind={kind} round={round} matches={tree.rounds[round - 1] ?? []} current={round === currentRound} />
            </div>
          ))}
          {column(r1, 1)}
          <Straight />
          {column(r2, 2)}
          <Join />
          <div className="space-y-3 md:flex md:flex-col md:justify-center md:space-y-0">{column(r3, 3)}</div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-flow-col">{tree.rounds.map((r, i) => column(r, i + 1))}</div>
      )}
      {tree.placement.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {tree.placement.map((m) => (
            <TreeMatch key={m.match} season={season} kind={kind} m={m} current={m.round === currentRound} onOpen={onOpen} />
          ))}
        </div>
      )}
    </section>
  )
}
