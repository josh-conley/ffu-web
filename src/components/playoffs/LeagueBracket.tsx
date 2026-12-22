import { Fragment, type ReactNode } from 'react'
import { FaToilet, FaTrophy } from 'react-icons/fa'
import { canBePromoted, canBeRelegated, type Tier } from '@/config'
import { movedBy, tierStakes, type BracketGame, type BracketKind, type BracketRound, type BracketTeam, type PlayoffBracket } from '@/selectors'
import { LEAGUE_STYLES } from '../leagues'
import { BracketGameCard, TeamRow, type TeamFacts } from './BracketGameCard'

// One league's playoff or toilet bowl bracket on the home page. From `sm` up it is a grid: a column
// per week, the two games of a round on rows 2–3 so they line up across columns, the final centred
// between them, and the round's side business (the byes, a place game) on its own row underneath.
// On a phone the same items stack in round order, since the home page never scrolls sideways.
//
// Lines join the semifinals to the final, which they always feed. None join round one to round two:
// round two is reseeded (best seed left v worst), so who meets whom isn't fixed until round one is
// over; its header says so instead. Everything that marks the bracket is in its league's color.

const TITLE: Record<BracketKind, { title: string; note: string }> = {
  playoffs: { title: 'Playoffs', note: 'Winners advance' },
  toilet: { title: 'Toilet Bowl', note: 'Losers advance' },
}

// Static class names (Tailwind only sees whole literals): where each item sits from `sm` up. Column
// 3 is the narrow one holding the join into the final.
const GRID = 'sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_1.25rem_minmax(0,1fr)]'
const COL = ['sm:col-start-1', 'sm:col-start-2', 'sm:col-start-4'] as const
const ROW_FOR_GAME = ['sm:row-start-2', 'sm:row-start-3'] as const
const CENTRED = 'sm:row-start-2 sm:row-span-2 sm:self-center'
const UNDERNEATH = 'sm:row-start-4 sm:mt-2'

/** A card with a small label over it (a place game, the byes). */
function Labelled({ label, tone = 'text-muted', className, children }: { label?: string; tone?: string; className: string; children: ReactNode }) {
  return (
    <div className={`min-w-0 space-y-1 ${className}`}>
      {label && <p className={`text-[10px] font-bold uppercase tracking-wide ${tone}`}>{label}</p>}
      {children}
    </div>
  )
}

/** The teams sitting out round one: green in the playoffs, red in the toilet bowl, where a bye is bad
 *  news (straight to the semifinals, where losers move on). */
function Byes({ kind, teams, tier, year, facts, className }: { kind: BracketKind; teams: BracketTeam[]; tier: Tier; year: string; facts: TeamFacts; className: string }) {
  const good = kind === 'playoffs'
  return (
    <Labelled label="Byes" tone={good ? 'text-positive' : 'text-negative'} className={className}>
      <div className={`divide-y divide-border border border-dashed bg-surface ${good ? 'border-positive' : 'border-negative'}`}>
        {teams.map((t) => (
          <TeamRow key={t.memberId} side={t} tier={tier} year={year} facts={facts} tone="even" score={undefined} plain={false} />
        ))}
      </div>
    </Labelled>
  )
}

/** "Week 15 · Live" while its games are being played, "· Final" once they're over. */
function weekLine(games: readonly BracketGame[], week: number): string {
  const live = games.some((g) => g.status === 'live')
  const final = games.every((g) => g.status === 'final')
  return `Week ${week}${live ? ' · Live' : final ? ' · Final' : ''}`
}

/** The round being played: the first not yet final. */
const currentRound = (rounds: readonly BracketRound[]) => rounds.findIndex((r) => r.games.some((g) => g.status !== 'final'))

function RoundHeader({ round, index, tier, current }: { round: BracketRound; index: number; tier: Tier; current: boolean }) {
  const style = LEAGUE_STYLES[tier]
  return (
    <header className={`border-b-2 pb-0.5 ${style.border} ${COL[index]} sm:row-start-1`}>
      <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-text">
        {round.label}
        {current && <span className={`px-1.5 py-px text-[9px] ${style.solidHeader}`}>This week</span>}
      </h4>
      <p className="text-[10px] font-semibold uppercase text-muted">
        {weekLine(round.games, round.week)}
        {index === 1 && ' · Reseeded'}
      </p>
    </header>
  )
}

/** The join from the two semifinals (rows 2 and 3) into the final, from `sm` up. */
function Join({ tier }: { tier: Tier }) {
  const line = LEAGUE_STYLES[tier].border
  return (
    <div aria-hidden className="relative hidden sm:col-start-3 sm:row-span-2 sm:row-start-2 sm:block">
      <div className={`absolute bottom-1/4 left-0 top-1/4 w-1/2 border-y-2 border-r-2 ${line}`} />
      <div className={`absolute left-1/2 right-0 top-1/2 border-t-2 ${line}`} />
    </div>
  )
}

export function LeagueBracket({ bracket, tier, year, facts, canOpen, onOpen }: {
  bracket: PlayoffBracket
  tier: Tier
  year: string
  facts: TeamFacts
  /** Whether a game has lineups to show yet (its week has begun). */
  canOpen: (game: BracketGame) => boolean
  onOpen: (game: BracketGame) => void
}) {
  const { title, note } = TITLE[bracket.kind]
  const last = bracket.rounds.length - 1
  const now = currentRound(bracket.rounds)
  // Promotion out of the playoffs (a league with one above: not Premier), relegation out of the toilet
  // bowl (a league with one below: not National).
  const moves = bracket.kind === 'playoffs' ? canBePromoted(tier) : canBeRelegated(tier)
  const moved = new Set(moves ? bracket.rounds.flatMap((r) => r.games.flatMap((g) => movedBy(bracket.kind, g))) : [])
  const card = (game: BracketGame, c: number) => (
    <BracketGameCard
      game={game}
      tier={tier}
      year={year}
      facts={facts}
      championship={bracket.kind === 'playoffs' && c === last && !game.placement}
      stakes={moves ? tierStakes(bracket.kind, game) : null}
      moved={moved}
      onOpen={canOpen(game) ? () => onOpen(game) : undefined}
    />
  )
  return (
    <section aria-label={`${LEAGUE_STYLES[tier].label} ${title}`} className="min-w-0 space-y-3">
      <h3 className="flex items-baseline gap-2 text-sm font-extrabold uppercase tracking-wider">
        {bracket.kind === 'playoffs' ? <FaTrophy aria-hidden className={`self-center ${LEAGUE_STYLES[tier].text}`} /> : <FaToilet aria-hidden className="self-center text-muted" />}
        {title}
        <span className="text-xs font-semibold normal-case tracking-normal text-muted">{note}</span>
      </h3>
      <div className={`grid gap-x-4 gap-y-3 ${GRID}`}>
        {bracket.rounds.map((round, c) => {
          const main = round.games.filter((g) => !g.placement)
          const side = round.games.find((g) => g.placement)
          return (
            <Fragment key={round.week}>
              <RoundHeader round={round} index={c} tier={tier} current={c === now} />
              {main.map((game, i) => (
                <div key={game.key} className={`min-w-0 ${COL[c]} ${c === last ? CENTRED : ROW_FOR_GAME[i]}`}>
                  {card(game, c)}
                </div>
              ))}
              {round.byes.length > 0 && <Byes kind={bracket.kind} teams={round.byes} tier={tier} year={year} facts={facts} className={`${COL[c]} ${UNDERNEATH}`} />}
              {side && (
                <Labelled label={side.label} className={`${COL[c]} ${UNDERNEATH}`}>
                  {card(side, c)}
                </Labelled>
              )}
            </Fragment>
          )
        })}
        {bracket.rounds.length === 3 && <Join tier={tier} />}
      </div>
    </section>
  )
}
