import type { SeasonData, SecondChanceSelection } from '@/empire/data'
import { pickLabel, pickName, rosterName, shortPlayerName, type PickValue } from '@/empire/selectors'
import { Nameplate } from './Nameplate'

/** A pool pick's last line: what it became ("→ 1.04 J. Love"), or its slot before its draft. */
function becameText(value: PickValue | undefined): string | undefined {
  if (!value || value.kind === 'future') return undefined
  if (value.kind === 'slotted') return `→ ${pickLabel(value)}`
  return `→ ${shortPlayerName(value.pick.player)}`
}

/**
 * One second-chance selection on the board, on the same plate as a Sleeper draft's pick: a player
 * by Sleeper's name, or a pool pick by a clean name ("2026 1.01"), whose it originally was, and
 * what it became. The sheet's own wording stays in the tooltip.
 */
export function SecondChanceCell({ season, s, value, spotlight, onToggle }: { season: SeasonData; s: SecondChanceSelection; value: PickValue | undefined; spotlight: number | null; onToggle: (rosterId: number) => void }) {
  const pick = s.pick
  const common = { tag: `Rd ${s.round}`, selected: spotlight === s.rosterId, dimmed: spotlight !== null && spotlight !== s.rosterId, onClick: () => onToggle(s.rosterId) }
  if (!pick) {
    return <Nameplate {...common} position={s.position ?? '?'} name={shortPlayerName({ id: s.playerId ?? '', name: s.name, position: s.position ?? '?', nflTeam: null })} title={`Round ${s.round}: ${s.name}`} footer={['', '']} />
  }
  const owner = pick.originalRosterId !== null ? rosterName(season, pick.originalRosterId) : ''
  return (
    <Nameplate
      {...common}
      position="PICK"
      name={pickName(pick)}
      title={`Round ${s.round}: ${pickName(pick)}${owner ? `, ${owner}'s` : ''} (sheet: "${s.name}")`}
      footer={[<span className="block truncate normal-case">{owner}</span>, '']}
      note={becameText(value)}
    />
  )
}
