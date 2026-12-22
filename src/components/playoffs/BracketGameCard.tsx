import { FaArrowDown, FaArrowUp, FaCheck, FaTrophy } from 'react-icons/fa'
import { nameForYear, type Tier } from '@/config'
import { isBracketTeam, type BracketGame, type BracketSide, type TierStakes } from '@/selectors'
import { TeamLink } from '../TeamLink'
import { formatPoints, recordLabel, uprText } from '../format'
import { LEAGUE_STYLES } from '../leagues'

// A playoff or toilet bowl game on the home page's bracket: a strip with what it's for and where it
// stands (Live, Final, its week), then both teams with their seed, logo, name, UPR and record, and
// score. What marks the game is in its league's color: the winner's edge bar, and the championship's
// strip and frame.

type Tone = 'won' | 'lost' | 'even'

export interface TeamFacts {
  /** Each team's UPR through the regular season. */
  upr: ReadonlyMap<string, number>
  /** Each team's regular-season record. */
  records: ReadonlyMap<string, { wins: number; losses: number; ties: number }>
}

const ROW = 'relative flex h-12 items-center gap-2 border-l-4 pl-1.5 pr-2 text-sm'

function Detail({ memberId, facts }: { memberId: string; facts: TeamFacts }) {
  const rating = facts.upr.get(memberId)
  const record = facts.records.get(memberId)
  const parts = [rating === undefined ? undefined : uprText(rating), record ? recordLabel(record) : undefined].filter(Boolean)
  return parts.length > 0 ? <span className="font-mono text-[11px] font-normal leading-tight text-muted">{parts.join(' · ')}</span> : undefined
}

export function TeamRow({ side, tier, year, facts, tone, score, plain, moved }: {
  side: BracketSide
  tier: Tier
  /** Its result here has moved it up a league (a green tag by its score) or down (red). */
  moved?: TierStakes['move'] | undefined
  year: string
  facts: TeamFacts
  tone: Tone
  score: number | undefined
  /** Inside a card that is itself a button: the name is text, not a second button. */
  plain: boolean
}) {
  if (!isBracketTeam(side)) return <div className={`${ROW} border-l-transparent text-xs italic text-muted`}>{side.pending}</div>
  // The winner's edge bar is the league's color on the LEFT border only: coloring the whole border
  // turned the divider under the row that color too (Josh, 2026-12-22). The loser dims.
  const edge = tone === 'won' ? `${LEAGUE_STYLES[tier].leftEdge} font-semibold` : tone === 'lost' ? 'border-l-transparent opacity-55' : 'border-l-transparent'
  return (
    <div className={`${ROW} ${edge}`}>
      <span className="w-4 shrink-0 text-right text-[11px] font-bold tabular-nums text-muted">
        <span className="sr-only">Seed </span>
        {side.seed}
      </span>
      <TeamLink ffuId={side.memberId} logoSize={22} tight plain={plain} detail={<Detail memberId={side.memberId} facts={facts} />} className="min-w-0 flex-1 gap-2">
        <span className="truncate leading-tight">{nameForYear(side.memberId, year) ?? side.memberId}</span>
      </TeamLink>
      {moved && <MovedTag move={moved} />}
      {tone === 'won' && <FaCheck aria-label="won" className="shrink-0 text-xs text-positive" />}
      {score !== undefined && <span className={`shrink-0 font-mono tabular-nums ${tone === 'won' ? 'font-bold' : ''}`}>{formatPoints(score)}</span>}
    </div>
  )
}

function toneOf(game: BracketGame, side: BracketSide): Tone {
  if (game.winnerId === undefined || !isBracketTeam(side)) return 'even'
  return side.memberId === game.winnerId ? 'won' : 'lost'
}

const EMPTY: ReadonlySet<string> = new Set()

const MOVE = {
  promotion: { verb: 'promoted', tag: 'Promoted', icon: FaArrowUp, tone: 'text-positive', edge: 'border-positive' },
  relegation: { verb: 'relegated', tag: 'Relegated', icon: FaArrowDown, tone: 'text-negative', edge: 'border-negative' },
} as const

/** Under a game that moves teams between leagues: who goes up (green) or down (red). */
function StakesNote({ stakes }: { stakes: TierStakes }) {
  const { verb, icon: Icon, tone } = MOVE[stakes.move]
  const text = stakes.who === 'both' ? `Both ${verb}` : `${stakes.who === 'winner' ? 'Winner' : 'Loser'} is ${verb}`
  return (
    <p className={`flex items-center gap-1.5 border-t border-border px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${tone}`}>
      <Icon aria-hidden />
      {text}
    </p>
  )
}

/** By a team's score once a game has moved it: Promoted / Relegated. */
function MovedTag({ move }: { move: TierStakes['move'] }) {
  const { tag, tone, edge } = MOVE[move]
  return <span className={`shrink-0 border px-1 text-[9px] font-bold uppercase ${edge} ${tone}`}>{tag}</span>
}

/** Where the game stands, at the strip's right: a pulsing dot while it's on. */
function Status({ game }: { game: BracketGame }) {
  if (game.status === 'live')
    return (
      <span className="inline-flex items-center gap-1 text-positive">
        <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-positive" /> Live
      </span>
    )
  return <span>{game.status === 'final' ? 'Final' : `Week ${game.week}`}</span>
}

const nameOf = (side: BracketSide, year: string) => (isBracketTeam(side) ? (nameForYear(side.memberId, year) ?? side.memberId) : side.pending)

/** Only the championship is framed in the league's color; every other game keeps a plain border
 *  (outlining the round being played too was a frame too many, Josh 2026-12-22). */
const frameOf = (tier: Tier, championship: boolean) => (championship ? `border-2 ${LEAGUE_STYLES[tier].border}` : 'border border-border')

export function BracketGameCard({ game, tier, year, facts, championship, stakes = null, moved = EMPTY, onOpen }: {
  game: BracketGame
  tier: Tier
  year: string
  facts: TeamFacts
  /** The title game: the trophy, and the league's color on the strip. */
  championship: boolean
  /** A game that moves teams between leagues: said under the teams (green up, red down). */
  stakes?: TierStakes | null
  /** The teams it has moved so far. */
  moved?: ReadonlySet<string>
  onOpen?: (() => void) | undefined
}) {
  const scored = game.status !== 'upcoming'
  const strip = championship ? LEAGUE_STYLES[tier].badge : 'bg-surface-2 text-muted'
  const body = (
    <>
      <div className={`flex items-center justify-between gap-2 px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${strip}`}>
        <span className="flex items-center gap-1.5">
          {championship && <FaTrophy aria-hidden />}
          {game.label}
        </span>
        <Status game={game} />
      </div>
      <div className="divide-y divide-border">
        {game.sides.map((side, i) => (
          <TeamRow
            key={i}
            side={side}
            tier={tier}
            year={year}
            facts={facts}
            tone={toneOf(game, side)}
            score={scored && isBracketTeam(side) ? (side.score ?? 0) : undefined}
            plain={onOpen !== undefined}
            moved={stakes && isBracketTeam(side) && moved.has(side.memberId) ? stakes.move : undefined}
          />
        ))}
      </div>
      {stakes && <StakesNote stakes={stakes} />}
    </>
  )
  const base = `block w-full bg-surface text-left shadow-sm ${frameOf(tier, championship)}`
  if (!onOpen) return <div className={base}>{body}</div>
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${game.label}: ${game.sides.map((s) => nameOf(s, year)).join(' v ')}. Open the lineups`}
      className={`${base} cursor-pointer transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent`}
    >
      {body}
    </button>
  )
}
