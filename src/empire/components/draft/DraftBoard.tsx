import { useState } from 'react'
import type { Draft, SeasonData } from '@/empire/data'
import { draftBoard, draftPositions, drafterOf, sleeperName, teamAtDraft } from '@/empire/selectors'
import { BoardFrame } from './BoardFrame'
import { PickCell } from './PickCell'
import { PositionLegend, RoundLabel, RoundRailCorner, TeamHeader } from './parts'

/** The username under a team's nameplate, unless the team's name already is it. */
function usernameFor(season: SeasonData, draft: Draft, rosterId: number): string | null {
  const managerId = drafterOf(season, draft, rosterId)
  const username = managerId ? sleeperName(managerId) : undefined
  return username && username !== teamAtDraft(season, draft, rosterId) ? username : null
}

/**
 * The draft as a board (as in ffu-web): a column per draft slot, a row per round, each pick in the
 * column of the slot it was originally due to. Click a team or any pick to spotlight every pick
 * that team made; again to clear. Scrolls sideways on a narrow screen with the round rail pinned.
 */
export function DraftBoard({ season, draft }: { season: SeasonData; draft: Draft }) {
  const [spotlight, setSpotlight] = useState<number | null>(null)
  const toggle = (rosterId: number) => setSpotlight((prev) => (prev === rosterId ? null : rosterId))
  const board = draftBoard(draft)
  const head = (
    <tr>
      <RoundRailCorner />
      {board.columns.map((rosterId) => (
        <TeamHeader
          key={rosterId}
          name={teamAtDraft(season, draft, rosterId)}
          username={usernameFor(season, draft, rosterId)}
          selected={spotlight === rosterId}
          dimmed={spotlight !== null && spotlight !== rosterId}
          onToggle={() => toggle(rosterId)}
        />
      ))}
    </tr>
  )
  const body = board.rounds.map((round) => (
    <tr key={round}>
      <RoundLabel round={round} snake={draft.format === 'snake'} />
      {board.columns.map((_, column) => {
        const pick = board.pickAt(round, column)
        return (
          <td key={column} className="p-0.5 align-top">
            {pick && <PickCell pick={pick} madeBy={teamAtDraft(season, draft, pick.rosterId)} spotlight={spotlight} onToggle={toggle} />}
          </td>
        )
      })}
    </tr>
  ))
  return (
    <div className="space-y-3">
      <PositionLegend positions={draftPositions(draft)} />
      <BoardFrame columns={board.columns.length} head={head} body={body} />
    </div>
  )
}
