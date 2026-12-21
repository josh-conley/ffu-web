import { FaArrowRightArrowLeft } from 'react-icons/fa6'
import type { DraftPick } from '@/data'
import { isTraded, pickLabel, shortPlayerName } from '@/selectors'
import { posBar, posTint } from '../positions'

/** Spotlight state: the chosen team's picks lift, the rest dim; nothing is chosen at first. */
function stateClass(spotlight: number | null, rosterId: number): string {
  if (spotlight === rosterId) return 'relative z-10 shadow-md ring-1 ring-accent'
  if (spotlight !== null) return 'opacity-30'
  return 'hover:ring-1 hover:ring-muted/40'
}

/**
 * A pick as a broadcast nameplate (as in ffu-web): tinted its position color, a chyron with the pick
 * and position over the player's name, and a footer of NFL team, who made the pick when it was a
 * traded one, and the overall number. Click to spotlight every pick that team made.
 */
export function PickCell({ pick, madeBy, spotlight, onToggle }: { pick: DraftPick; madeBy: string; spotlight: number | null; onToggle: (rosterId: number) => void }) {
  const { player } = pick
  const traded = isTraded(pick)
  return (
    <button
      type="button"
      onClick={() => onToggle(pick.rosterId)}
      aria-pressed={spotlight === pick.rosterId}
      title={`${pickLabel(pick)} ${player.name}${traded ? `, made by ${madeBy}` : ''}`}
      className={`relative flex w-full flex-col overflow-hidden text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${posTint(player.position)} ${stateClass(spotlight, pick.rosterId)}`}
    >
      <span className={`flex items-center justify-between gap-1 px-1.5 py-0.5 ${posBar(player.position)}`}>
        <span className="font-mono text-[10px] font-bold tabular-nums">{pickLabel(pick)}</span>
        <span className="text-[10px] font-extrabold uppercase tracking-wide">{player.position}</span>
      </span>
      <span className="flex flex-col gap-0.5 px-2 py-1.5">
        <span className="truncate text-xs font-bold leading-tight tracking-tight">{shortPlayerName(player)}</span>
        <span className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1 font-mono text-[9px] uppercase tracking-wide text-muted sm:text-[10px]">
          <span>{player.nflTeam ?? ''}</span>
          {traded ? (
            <span className="flex min-w-0 items-center justify-center gap-1 font-bold normal-case text-accent-text">
              <FaArrowRightArrowLeft className="shrink-0 text-[8px]" aria-label="Traded pick, made by" />
              <span className="truncate">{madeBy}</span>
            </span>
          ) : (
            <span aria-hidden />
          )}
          <span className="tabular-nums">#{pick.overall}</span>
        </span>
      </span>
    </button>
  )
}
