import type { SeasonData, SecondChanceDraft, SecondChanceSelection } from '@/data'
import { managerName, rosterName, sleeperName, teamOf } from '@/selectors'
import { posBar, posTint } from '../positions'
import { BoardFrame } from './BoardFrame'
import { RoundLabel, RoundRailCorner } from './parts'

/** One selection: a player in their position's colors, or a pick in plain gray with the sheet's wording. */
function Cell({ s }: { s: SecondChanceSelection }) {
  const pos = s.kind === 'pick' ? 'PICK' : (s.position ?? '?')
  return (
    <div title={s.name} className={`flex flex-col overflow-hidden ${s.kind === 'pick' ? 'bg-surface-2' : posTint(pos)}`}>
      <span className={`flex items-center justify-between px-1.5 py-0.5 ${s.kind === 'pick' ? 'bg-border text-text' : posBar(pos)}`}>
        <span className="font-mono text-[10px] font-bold">R{s.round}</span>
        <span className="text-[10px] font-extrabold uppercase tracking-wide">{pos}</span>
      </span>
      <span className="truncate px-2 py-1.5 text-xs font-bold leading-tight tracking-tight">{s.name}</span>
    </div>
  )
}

/**
 * A second-chance draft as a board: a column per participating team, a row per round. Within a
 * round the order isn't known (the sheets didn't keep it), so a row is just each team's pick.
 */
export function SecondChanceBoard({ season, draft }: { season: SeasonData; draft: SecondChanceDraft }) {
  const cell = new Map(draft.selections.map((s) => [`${s.round}-${s.rosterId}`, s]))
  const rounds = Array.from({ length: draft.rounds }, (_, i) => i + 1)
  const head = (
    <tr>
      <RoundRailCorner />
      {draft.teams.map((rosterId) => {
        const managerId = teamOf(season, rosterId).managerId
        return (
          <th key={rosterId} scope="col" className="bg-surface-2 px-1 py-2 text-center align-top">
            <span className="block truncate text-[11px] font-extrabold uppercase leading-tight">{rosterName(season, rosterId)}</span>
            <span className="block truncate text-[10px] font-medium text-muted">{managerId ? (sleeperName(managerId) ?? managerName(managerId)) : ''}</span>
          </th>
        )
      })}
    </tr>
  )
  const body = rounds.map((round) => (
    <tr key={round}>
      <RoundLabel round={round} snake={false} />
      {draft.teams.map((rosterId) => {
        const s = cell.get(`${round}-${rosterId}`)
        return (
          <td key={rosterId} className="p-0.5 align-top">
            {s && <Cell s={s} />}
          </td>
        )
      })}
    </tr>
  ))
  return <BoardFrame columns={draft.teams.length} head={head} body={body} minWidth={draft.teams.length * 9} />
}
