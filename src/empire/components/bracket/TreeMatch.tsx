import { FaCheck, FaTrophy } from 'react-icons/fa'
import type { BracketMatch, Game, SeasonData } from '@/empire/data'
import { formatPoints, recordLabel } from '@/empire/lib/format'
import { bracketLabel, consolationFormat, matchOutcome, nextFirstHolder, rosterName, seeds, sleeperName, teamOf, weekStatus, type WeekStatus } from '@/empire/selectors'
import { ReigningMark } from '@/empire/components/ReigningMark'
import { sourceText } from './sourceText'

interface RowProps {
  season: SeasonData
  rosterId: number | null
  fallback: string
  points: number | undefined
  result: 'won' | 'lost' | null
  leading: boolean
  /** A row with no game (the Byes box): no score column. */
  scoreless?: boolean
  /** In the losers bracket, holds its own first in the next rookie draft: the lower it finishes, the higher that pick. */
  ownsFirst: boolean
  /** Last season's champion: a second title in a row ends the league. */
  reigning: boolean
}

// The winner gets a thick bar down its left edge, its check and a bold name; the loser dims.
const ROW_TONE = { won: 'border-accent', lost: 'border-transparent opacity-55', none: 'border-transparent' }

const TAG = 'ml-1.5 px-1 text-[9px] font-bold uppercase'

/** The line under a team's name: username (unless it's the name), regular-season record, its own 1st. */
function Subline({ season, rosterId, ownsFirst }: { season: SeasonData; rosterId: number; ownsFirst: boolean }) {
  const team = teamOf(season, rosterId)
  const username = team.managerId ? sleeperName(team.managerId) : undefined
  return (
    <span className="block truncate text-[11px] text-muted">
      {username && username !== rosterName(season, rosterId) ? `${username} · ` : ''}
      {recordLabel(team.record)}
      {ownsFirst && (
        <span
          className={`${TAG} border border-notable text-notable`}
          title={`Holds its own ${Number(season.year) + 1} 1st-round pick: the lower it finishes, the higher that pick (draft order is the standings reversed)`}
        >
          Own 1st
        </span>
      )}
    </span>
  )
}

/** One team in a match: seed, name, username and record, and its score; winner checked, loser dimmed. */
export function TeamRow({ season, rosterId, fallback, points, result, leading, ownsFirst, reigning, scoreless = false }: RowProps) {
  if (rosterId === null) return <div className="px-3 py-2 text-sm italic text-muted">{fallback}</div>
  const strong = result === 'won' || leading
  return (
    <div className={`flex items-center gap-2 border-l-4 px-3 py-2 ${ROW_TONE[result ?? 'none']}`}>
      <span className="w-6 shrink-0 text-center font-mono text-xs font-bold text-muted">{seeds(season).get(rosterId)}</span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="flex min-w-0 items-center">
          <span className={`truncate text-sm ${strong ? 'font-extrabold' : 'font-semibold'}`}>{rosterName(season, rosterId)}</span>
          {reigning && <ReigningMark year={season.year} />}
        </span>
        <Subline season={season} rosterId={rosterId} ownsFirst={ownsFirst} />
      </span>
      {result === 'won' && <FaCheck aria-label="won" className="shrink-0 text-xs text-positive" />}
      {!scoreless && <span className={`shrink-0 font-mono text-sm tabular-nums ${strong ? 'font-bold' : ''}`}>{points === undefined ? '—' : formatPoints(points)}</span>}
    </div>
  )
}

function StatusChip({ status, week }: { status: WeekStatus; week: number | undefined }) {
  if (status === 'live')
    return (
      <span className="inline-flex items-center gap-1 text-positive">
        <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-positive" /> Live
      </span>
    )
  return <span>{status === 'final' ? 'Final' : `Week ${week ?? '?'}`}</span>
}

export interface TreeMatchProps {
  season: SeasonData
  kind: 'playoff' | 'consolation'
  m: BracketMatch
  onOpen: (game: Game) => void
  /** The defending champion's roster, crowned wherever it appears. */
  reigning: number | null
}

/** Everything a match box shows that comes from the season: its week, status, game, result and leader. */
function matchView(season: SeasonData, kind: 'playoff' | 'consolation', m: BracketMatch) {
  const week = season.playoffWeeks[m.round - 1]
  const status: WeekStatus = week === undefined ? 'upcoming' : weekStatus(season, week)
  const { game, gameWinner } = matchOutcome(season, kind, m)
  const leader = status === 'live' && game ? [...game.sides].sort((a, b) => b.points - a.points)[0]?.rosterId : undefined
  return {
    week,
    status,
    game,
    gameWinner,
    leader,
    pointsOf: (id: number | null) => (status === 'upcoming' ? undefined : game?.sides.find((s) => s.rosterId === id)?.points),
    toilet: kind === 'consolation' && consolationFormat(season) === 'toilet_bowl',
  }
}

/** A bracket match as the home page shows it: the two teams in full, its status, and the trophy treatment for the final. */
export function TreeMatch({ season, kind, m, onOpen, reigning }: TreeMatchProps) {
  const { week, status, game, gameWinner, leader, pointsOf, toilet } = matchView(season, kind, m)
  const final = kind === 'playoff' && m.place === 1
  // Only the final is framed; every other game keeps a plain border (outlining this week's round too
  // was a frame too many, Josh 2026-12-22). This week's round is marked in its header instead.
  const frame = final ? 'border-2 border-notable' : 'border border-border'
  const body = (
    <>
      <div className={`flex items-center justify-between gap-2 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide ${final ? 'bg-notable-bg text-notable' : 'bg-surface-2 text-muted'}`}>
        <span className="flex items-center gap-1.5">
          {final && <FaTrophy aria-hidden />}
          {bracketLabel(season, kind, m.round, m.place)}
        </span>
        <StatusChip status={status} week={week} />
      </div>
      {m.rosterIds.map((id, i) => (
        <TeamRow
          key={i}
          season={season}
          rosterId={id}
          fallback={sourceText(m.sources[i] ?? null, toilet)}
          points={pointsOf(id)}
          result={gameWinner === null || id === null ? null : gameWinner === id ? 'won' : 'lost'}
          leading={id !== null && id === leader}
          ownsFirst={kind === 'consolation' && id !== null && nextFirstHolder(season, id) === id}
          reigning={id !== null && id === reigning}
        />
      ))}
    </>
  )
  const base = `block w-full overflow-hidden bg-surface text-left shadow-sm ${frame}`
  // Once Sleeper has paired the teams there's a box score to open, before kickoff too (the
  // lineups), as the Matchups page's cards allow. A pairing only the bracket knows has none.
  if (!game) return <div className={base}>{body}</div>
  return (
    <button type="button" onClick={() => onOpen(game)} className={`${base} transition hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent`} aria-label={`${bracketLabel(season, kind, m.round, m.place)}: open box score`}>
      {body}
    </button>
  )
}
