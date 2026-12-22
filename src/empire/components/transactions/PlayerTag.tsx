import type { PlayerMap } from '@/empire/data'
import { PosBadge } from '@/empire/components/PosBadge'

/** A player in a transaction: position badge, name, and NFL team (Sleeper's current one). */
export function PlayerTag({ playerId, players }: { playerId: string; players: PlayerMap }) {
  const p = players[playerId]
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <PosBadge pos={p?.position ?? '?'} />
      <span className="truncate font-medium">{p?.name ?? `Player ${playerId}`}</span>
      {p?.team && <span className="text-xs text-muted">{p.team}</span>}
    </span>
  )
}
