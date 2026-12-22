import { useState } from 'react'
import type { SeasonData, SecondChanceDraft, SecondChanceSelection } from '@/data'
import { orderedPositions, rosterName, shortPlayerName, sleeperName, teamOf } from '@/selectors'
import { BoardFrame } from './BoardFrame'
import { Nameplate } from './Nameplate'
import { PositionLegend, RoundLabel, RoundRailCorner, TeamHeader } from './parts'

const positionOf = (s: SecondChanceSelection) => (s.kind === 'pick' ? 'PICK' : (s.position ?? '?'))

/** The username under a team's nameplate, unless the team's name already is it. */
function usernameFor(season: SeasonData, rosterId: number): string | null {
  const managerId = teamOf(season, rosterId).managerId
  const username = managerId ? sleeperName(managerId) : undefined
  return username && username !== rosterName(season, rosterId) ? username : null
}

/** One selection on the board: a player, or a pick in the sheet's own words. */
function Cell({ s, spotlight, onToggle }: { s: SecondChanceSelection; spotlight: number | null; onToggle: (rosterId: number) => void }) {
  const position = positionOf(s)
  const name = s.kind === 'pick' ? s.name : shortPlayerName({ id: s.playerId ?? '', name: s.name, position, nflTeam: null })
  return (
    <Nameplate
      tag={`Rd ${s.round}`}
      position={position}
      name={name}
      title={`Round ${s.round}: ${s.name}`}
      footer={['', '']}
      wrap={s.kind === 'pick'}
      selected={spotlight === s.rosterId}
      dimmed={spotlight !== null && spotlight !== s.rosterId}
      onClick={() => onToggle(s.rosterId)}
    />
  )
}

/**
 * A second-chance draft as a board, built from the same parts as a Sleeper draft's (DraftBoard): a
 * column per team, a row per round, a click to spotlight a team. Two things differ because the
 * sheets don't have them: a plate shows its round rather than a pick number (the order within a
 * round wasn't kept), and no NFL team (only the player's current one is known).
 */
export function SecondChanceBoard({ season, draft }: { season: SeasonData; draft: SecondChanceDraft }) {
  const [spotlight, setSpotlight] = useState<number | null>(null)
  const toggle = (rosterId: number) => setSpotlight((prev) => (prev === rosterId ? null : rosterId))
  const cell = new Map(draft.selections.map((s) => [`${s.round}-${s.rosterId}`, s]))
  const rounds = Array.from({ length: draft.rounds }, (_, i) => i + 1)
  const head = (
    <tr>
      <RoundRailCorner />
      {draft.teams.map((rosterId) => (
        <TeamHeader
          key={rosterId}
          name={rosterName(season, rosterId)}
          username={usernameFor(season, rosterId)}
          selected={spotlight === rosterId}
          dimmed={spotlight !== null && spotlight !== rosterId}
          onToggle={() => toggle(rosterId)}
        />
      ))}
    </tr>
  )
  const body = rounds.map((round) => (
    <tr key={round}>
      <RoundLabel round={round} snake={false} />
      {draft.teams.map((rosterId) => {
        const s = cell.get(`${round}-${rosterId}`)
        return (
          <td key={rosterId} className="p-0.5 align-top">
            {s && <Cell s={s} spotlight={spotlight} onToggle={toggle} />}
          </td>
        )
      })}
    </tr>
  ))
  return (
    <div className="space-y-3">
      <PositionLegend positions={orderedPositions(draft.selections.map(positionOf))} />
      <BoardFrame columns={draft.teams.length} of={season.teams.length} head={head} body={body} />
    </div>
  )
}
