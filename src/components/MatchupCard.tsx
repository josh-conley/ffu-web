import type { Game, GameSide, SeasonData } from '@/data'
import { formatPoints } from '@/lib/format'
import { gameLabel, rosterName, teamOf, type WeekStatus } from '@/selectors'
import { TeamName } from './TeamName'

/** The winner of a decided game, or null for a tie (and for a game still being played). */
function winnerOf(game: Game, status: WeekStatus): number | null {
  if (status !== 'final') return null
  const [a, b] = game.sides
  return a.points === b.points ? null : a.points > b.points ? a.rosterId : b.rosterId
}

function Row({ season, side, tone, leading }: { season: SeasonData; side: GameSide; tone: 'won' | 'lost' | 'even'; leading: boolean }) {
  const toneClass = tone === 'won' ? 'border-accent font-semibold' : tone === 'lost' ? 'border-transparent text-muted' : 'border-transparent'
  return (
    <div className={`flex items-center justify-between gap-3 border-l-2 pl-2 ${toneClass}`}>
      <span className="min-w-0 truncate">
        <TeamName season={season} team={teamOf(season, side.rosterId)} hover={false} bold={false} />
      </span>
      <span className={`shrink-0 font-mono tabular-nums ${leading ? 'font-semibold' : ''}`}>{formatPoints(side.points)}</span>
    </div>
  )
}

// 'In progress', not 'Live': the week runs Thursday to Monday, and between games nothing is being played.
const STATUS_NOTE: Partial<Record<WeekStatus, string>> = { live: 'In progress', upcoming: 'Not started' }

/**
 * One game: both teams and their scores, the winner marked once it's final (a live game only bolds
 * the leader). The whole card opens the box score.
 */
export function MatchupCard({ season, game, status, onOpen }: { season: SeasonData; game: Game; status: WeekStatus; onOpen: () => void }) {
  const winner = winnerOf(game, status)
  const [a, b] = game.sides
  const leader = a.points === b.points ? null : a.points > b.points ? a.rosterId : b.rosterId
  const label = gameLabel(season, game)
  const note = STATUS_NOTE[status]
  const names = game.sides.map((s) => rosterName(season, s.rosterId)).join(' vs ')
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${names}: open box score`}
      className="block w-full border border-border bg-surface p-3 text-left shadow-sm transition-colors hover:border-accent hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      {(label || note) && (
        <div className="mb-2 flex justify-between gap-2 text-xs font-bold uppercase tracking-wide text-muted">
          <span className={game.bracket?.place === 1 && game.kind === 'playoff' ? 'text-notable' : ''}>{label}</span>
          {note && <span className={status === 'live' ? 'text-positive' : ''}>{note}</span>}
        </div>
      )}
      <div className="space-y-1">
        {game.sides.map((side) => (
          <Row
            key={side.rosterId}
            season={season}
            side={side}
            tone={status !== 'final' ? 'even' : winner === null ? 'even' : side.rosterId === winner ? 'won' : 'lost'}
            leading={status === 'live' && side.rosterId === leader}
          />
        ))}
      </div>
    </button>
  )
}
