import { FaArrowRightArrowLeft } from 'react-icons/fa6'
import type { DraftPick } from '@/empire/data'
import { isTraded, pickLabel, shortPlayerName } from '@/empire/selectors'
import { Nameplate } from './Nameplate'

/** Who made a traded pick, on the plate's last line. */
function MadeBy({ name }: { name: string }) {
  return (
    <span className="flex min-w-0 items-center gap-1 font-semibold text-accent">
      <FaArrowRightArrowLeft className="shrink-0 text-[8px]" aria-label="Traded pick, made by" />
      <span className="truncate">{name}</span>
    </span>
  )
}

/** A Sleeper draft's pick: its slot, overall number and the player's NFL team then, and who made it when it was traded. */
export function PickCell({ pick, madeBy, spotlight, onToggle }: { pick: DraftPick; madeBy: string; spotlight: number | null; onToggle: (rosterId: number) => void }) {
  const { player } = pick
  const traded = isTraded(pick)
  return (
    <Nameplate
      tag={pickLabel(pick)}
      position={player.position}
      name={shortPlayerName(player)}
      title={`${pickLabel(pick)} ${player.name}${traded ? `, made by ${madeBy}` : ''}`}
      footer={[`#${pick.overall}`, player.nflTeam ?? '']}
      note={traded ? <MadeBy name={madeBy} /> : undefined}
      selected={spotlight === pick.rosterId}
      dimmed={spotlight !== null && spotlight !== pick.rosterId}
      onClick={() => onToggle(pick.rosterId)}
    />
  )
}
