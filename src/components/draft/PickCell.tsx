import { FaArrowRightArrowLeft } from 'react-icons/fa6'
import type { DraftPick } from '@/data'
import { isTraded, pickLabel, shortPlayerName } from '@/selectors'
import { Nameplate } from './Nameplate'

/** Who made a traded pick, in the footer's middle. */
function MadeBy({ name }: { name: string }) {
  return (
    <span className="flex min-w-0 items-center justify-center gap-1 font-bold normal-case text-accent-text">
      <FaArrowRightArrowLeft className="shrink-0 text-[8px]" aria-label="Traded pick, made by" />
      <span className="truncate">{name}</span>
    </span>
  )
}

/** A Sleeper draft's pick: its slot and overall number, the player's NFL team then, and who made it when traded. */
export function PickCell({ pick, madeBy, spotlight, onToggle }: { pick: DraftPick; madeBy: string; spotlight: number | null; onToggle: (rosterId: number) => void }) {
  const { player } = pick
  const traded = isTraded(pick)
  return (
    <Nameplate
      tag={pickLabel(pick)}
      position={player.position}
      name={shortPlayerName(player)}
      title={`${pickLabel(pick)} ${player.name}${traded ? `, made by ${madeBy}` : ''}`}
      footer={[player.nflTeam ?? '', traded ? <MadeBy name={madeBy} /> : null, `#${pick.overall}`]}
      selected={spotlight === pick.rosterId}
      dimmed={spotlight !== null && spotlight !== pick.rosterId}
      onClick={() => onToggle(pick.rosterId)}
    />
  )
}
