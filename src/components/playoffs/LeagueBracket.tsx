import { Fragment, type ReactNode } from 'react'
import { nameForYear, type Tier } from '@/config'
import { isBracketTeam, type BracketGame, type BracketKind, type BracketSide, type BracketTeam, type PlayoffBracket } from '@/selectors'
import { TeamLink } from '../TeamLink'
import { formatPoints, uprText } from '../format'
import { LEAGUE_STYLES } from '../leagues'

// One league's playoff or toilet bowl bracket on the home page. From `sm` up it is a grid: a column
// per week, the two games of a round on rows 2–3 so they line up across columns, the final centred
// between them, and the round's side business (the byes, a place game) on its own row underneath.
// On a phone the same items stack in round order, since the home page never scrolls sideways. No
// connector lines: round two is reseeded, so who meets whom isn't fixed until round one is over.
//
// Every team row is the same height (seed, logo, name over its UPR, score), and a place not filled
// yet holds that height too, so the cards stay even as the bracket fills in.

const TITLE: Record<BracketKind, { title: string; note: string }> = {
  playoffs: { title: 'Playoffs', note: 'Winners advance' },
  toilet: { title: 'Toilet Bowl', note: 'Losers advance' },
}

// Static class names (Tailwind only sees whole literals): where each item sits from `sm` up.
const COL = ['sm:col-start-1', 'sm:col-start-2', 'sm:col-start-3'] as const
const ROW_FOR_GAME = ['sm:row-start-2', 'sm:row-start-3'] as const
const CENTRED = 'sm:row-start-2 sm:row-span-2 sm:self-center'
const UNDERNEATH = 'sm:row-start-4 sm:mt-2'

type Tone = 'won' | 'lost' | 'even'

const TONE: Record<Tone, string> = {
  won: 'border-l-accent font-semibold',
  lost: 'border-l-transparent text-muted',
  even: 'border-l-transparent',
}

const ROW = 'relative flex h-11 items-center gap-2 border-l-2 pl-1.5 pr-2 text-sm'

interface RowProps {
  side: BracketSide
  year: string
  upr: ReadonlyMap<string, number>
  tone: Tone
  /** The score to show, once the game's week has begun. */
  score?: number | undefined
  /** Inside a card that is itself a button: the name is text, not a second button. */
  plain: boolean
}

function TeamRow({ side, year, upr, tone, score, plain }: RowProps) {
  if (!isBracketTeam(side)) return <div className={`${ROW} border-l-transparent text-xs italic text-muted`}>{side.pending}</div>
  const rating = upr.get(side.memberId)
  const detail = rating === undefined ? undefined : <span className="font-mono text-[11px] font-normal leading-tight text-muted">{uprText(rating)}</span>
  return (
    <div className={`${ROW} ${TONE[tone]}`}>
      <span className="w-4 shrink-0 text-right text-[11px] font-normal tabular-nums text-muted">
        <span className="sr-only">Seed </span>
        {side.seed}
      </span>
      <TeamLink ffuId={side.memberId} logoSize={20} tight plain={plain} detail={detail} className="min-w-0 flex-1 gap-2">
        <span className="truncate leading-tight">{nameForYear(side.memberId, year) ?? side.memberId}</span>
      </TeamLink>
      {score !== undefined && <span className="shrink-0 font-mono tabular-nums">{formatPoints(score)}</span>}
    </div>
  )
}

function toneOf(game: BracketGame, side: BracketSide): Tone {
  if (game.winnerId === undefined || !isBracketTeam(side)) return 'even'
  return side.memberId === game.winnerId ? 'won' : 'lost'
}

const nameOf = (side: BracketSide, year: string) => (isBracketTeam(side) ? (nameForYear(side.memberId, year) ?? side.memberId) : side.pending)

function GameCard({ game, year, upr, onOpen }: { game: BracketGame; year: string; upr: ReadonlyMap<string, number>; onOpen?: (() => void) | undefined }) {
  const scored = game.status !== 'upcoming'
  const rows = game.sides.map((side, i) => (
    <TeamRow key={i} side={side} year={year} upr={upr} tone={toneOf(game, side)} score={scored && isBracketTeam(side) ? (side.score ?? 0) : undefined} plain={onOpen !== undefined} />
  ))
  const base = 'block w-full divide-y divide-border border border-border bg-surface text-left'
  if (!onOpen) return <div className={base}>{rows}</div>
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${game.label}: ${game.sides.map((s) => nameOf(s, year)).join(' v ')}. Open the lineups`}
      className={`${base} cursor-pointer transition-colors hover:border-accent hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent`}
    >
      {rows}
    </button>
  )
}

/** A card with a small label over it (a place game, the final, the byes). */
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
function Byes({ kind, teams, year, upr, className }: { kind: BracketKind; teams: BracketTeam[]; year: string; upr: ReadonlyMap<string, number>; className: string }) {
  const good = kind === 'playoffs'
  return (
    <Labelled label="Byes" tone={good ? 'text-positive' : 'text-negative'} className={className}>
      <div className={`divide-y divide-border border border-dashed bg-surface ${good ? 'border-positive' : 'border-negative'}`}>
        {teams.map((t) => (
          <TeamRow key={t.memberId} side={t} year={year} upr={upr} tone="even" plain={false} />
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

export function LeagueBracket({ bracket, tier, year, upr, canOpen, onOpen }: {
  bracket: PlayoffBracket
  tier: Tier
  year: string
  /** Each team's UPR through the regular season. */
  upr: ReadonlyMap<string, number>
  /** Whether a game has lineups to show yet (its week has begun). */
  canOpen: (game: BracketGame) => boolean
  onOpen: (game: BracketGame) => void
}) {
  const { title, note } = TITLE[bracket.kind]
  const last = bracket.rounds.length - 1
  const card = (game: BracketGame) => <GameCard game={game} year={year} upr={upr} onOpen={canOpen(game) ? () => onOpen(game) : undefined} />
  return (
    <section aria-label={`${LEAGUE_STYLES[tier].label} ${title}`} className="min-w-0 space-y-3">
      <h3 className="flex items-baseline gap-2 text-sm font-bold uppercase tracking-wider">
        {title}
        <span className="text-xs font-semibold normal-case tracking-normal text-muted">{note}</span>
      </h3>
      <div className="grid gap-x-4 gap-y-3 sm:grid-cols-3">
        {bracket.rounds.map((round, c) => {
          const main = round.games.filter((g) => !g.placement)
          const side = round.games.find((g) => g.placement)
          return (
            <Fragment key={round.week}>
              <header className={`border-b-2 border-accent pb-0.5 ${COL[c]} sm:row-start-1`}>
                <h4 className="text-xs font-bold uppercase tracking-wide text-text">{round.label}</h4>
                <p className="text-[10px] font-semibold uppercase text-muted">{weekLine(round.games, round.week)}</p>
              </header>
              {main.map((game, i) => (
                <Labelled key={game.key} {...(c === last ? { label: game.label } : {})} className={`${COL[c]} ${c === last ? CENTRED : ROW_FOR_GAME[i]}`}>
                  {card(game)}
                </Labelled>
              ))}
              {round.byes.length > 0 && <Byes kind={bracket.kind} teams={round.byes} year={year} upr={upr} className={`${COL[c]} ${UNDERNEATH}`} />}
              {side && (
                <Labelled label={side.label} className={`${COL[c]} ${UNDERNEATH}`}>
                  {card(side)}
                </Labelled>
              )}
            </Fragment>
          )
        })}
      </div>
    </section>
  )
}
