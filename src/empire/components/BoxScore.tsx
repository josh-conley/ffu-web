import type { ReactNode } from 'react'
import type { LineupPlayer, PlayerMap, SeasonData, SeasonTeam, TeamLineup } from '@/empire/data'
import { formatPoints } from '@/empire/lib/format'
import { benchByPoints } from '@/empire/selectors'
import { TeamName } from './TeamName'
import { PosBadge } from './PosBadge'

// The head-to-head box score: the two lineups slot by slot (name | pts | slot | pts | name), then
// each bench. Everything on a team that week, taxi squad and IR included, is in one or the other,
// so the box score is also the week's two rosters.

const COLS = 'grid grid-cols-[minmax(0,1fr)_3rem_2.75rem_3rem_minmax(0,1fr)] items-center gap-x-1 sm:gap-x-2'

export interface BoxSide {
  team: SeasonTeam
  points: number
  lineup: TeamLineup
}

function PlayerCell({ player, players, align }: { player: LineupPlayer | undefined; players: PlayerMap; align: 'left' | 'right' }) {
  const right = align === 'right' ? 'text-right' : ''
  if (!player) return <span />
  if (player.playerId === null) return <span className={`truncate italic text-dim ${right}`}>Empty</span>
  const info = players[player.playerId]
  return (
    <span className={`min-w-0 truncate ${right}`} title={info?.name}>
      {info?.name ?? `Player ${player.playerId}`}
      {info && <span className="ml-1 text-[10px] text-muted">{info.position}</span>}
    </span>
  )
}

const Points = ({ player }: { player: LineupPlayer | undefined }) => (
  <span className="text-right font-mono text-xs tabular-nums">{player ? player.points.toFixed(2) : ''}</span>
)

function Line({ left, right, players, middle }: { left?: LineupPlayer; right?: LineupPlayer; players: PlayerMap; middle: ReactNode }) {
  return (
    <div className={`${COLS} border-b border-border px-2 py-1.5 text-sm last:border-b-0 sm:px-3`}>
      <PlayerCell player={left} players={players} align="left" />
      <Points player={left} />
      <span className="flex justify-center">{middle}</span>
      <span className="font-mono text-xs tabular-nums">{right ? right.points.toFixed(2) : ''}</span>
      <PlayerCell player={right} players={players} align="right" />
    </div>
  )
}

function Heads({ season, sides }: { season: SeasonData; sides: readonly [BoxSide, BoxSide] }) {
  const [a, b] = sides
  return (
    <div className={`${COLS} border-b-2 border-border bg-surface-2 px-2 py-2 sm:px-3`}>
      <span className="truncate font-bold">
        <TeamName season={season} team={a.team} hover={false} />
      </span>
      <span className="text-right font-mono font-bold tabular-nums">{formatPoints(a.points)}</span>
      <span />
      <span className="font-mono font-bold tabular-nums">{formatPoints(b.points)}</span>
      <span className="truncate text-right font-bold">
        <TeamName season={season} team={b.team} hover={false} />
      </span>
    </div>
  )
}

export function BoxScore({ season, sides, players }: { season: SeasonData; sides: readonly [BoxSide, BoxSide]; players: PlayerMap }) {
  const [a, b] = sides
  const benchA = benchByPoints(a.lineup)
  const benchB = benchByPoints(b.lineup)
  return (
    <div>
      <Heads season={season} sides={sides} />
      {season.starterSlots.map((slot, i) => (
        <Line key={i} left={a.lineup.starters[i]} right={b.lineup.starters[i]} players={players} middle={<PosBadge pos={slot} />} />
      ))}
      <div className="bg-surface-2 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-muted">Bench, taxi &amp; IR</div>
      {Array.from({ length: Math.max(benchA.length, benchB.length) }, (_, i) => (
        <Line key={i} left={benchA[i]} right={benchB[i]} players={players} middle={<span className="text-[10px] font-semibold text-muted">BN</span>} />
      ))}
    </div>
  )
}
