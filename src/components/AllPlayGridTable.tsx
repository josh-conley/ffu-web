import { getMember, nameForYear } from '@/config'
import type { AllPlayGrid, AllPlayRecord } from '@/selectors'
import { recordLabel } from './format'
import { TeamCell } from './TeamCell'

// The all-play H2H matrix: rows and columns are the teams in scope, a cell is the row team's
// record against the column team. Square-cornered and horizontally scrollable like every other
// table here, with the team column pinned. Column headers use abbreviations to keep the grid
// compact; the full name is the header's accessible name and tooltip, and the row names are full.

function gamesLabel(games: number): string {
  return `${games} ${games === 1 ? 'week' : 'weeks'}`
}

function Cell({ rowId, colId, rowName, colName, record }: {
  rowId: string
  colId: string
  rowName: string
  colName: string
  record: AllPlayRecord | undefined
}) {
  if (rowId === colId) {
    return <td className="bg-surface-2 px-2 py-1.5 text-center text-muted">—</td>
  }
  const games = record === undefined ? 0 : record.wins + record.losses + record.ties
  if (record === undefined || games === 0) {
    return (
      <td className="px-2 py-1.5 text-center font-mono text-muted" title={`${rowName} vs ${colName}: no shared weeks`}>
        —
      </td>
    )
  }
  const tone = record.wins > record.losses ? 'text-positive font-semibold' : record.wins < record.losses ? 'text-negative' : ''
  return (
    <td
      className="px-2 py-1.5 text-center"
      title={`${rowName} vs ${colName}: ${recordLabel(record)} over ${gamesLabel(games)}`}
    >
      <span className={`font-mono text-xs tabular-nums ${tone}`}>{recordLabel(record)}</span>
    </td>
  )
}

export function AllPlayGridTable({ grid, year }: { grid: AllPlayGrid; year?: string }) {
  const nameOf = (id: string) => (year === undefined ? getMember(id)?.name : nameForYear(id, year)) ?? id
  return (
    <div className="overflow-x-auto border border-border bg-surface shadow-sm">
      <table className="w-max text-sm">
        <caption className="sr-only">
          All-play head-to-head records{year === undefined ? ', all time' : ` for ${year}`}. Each cell is the row team's
          regular-season record against the column team in the weeks both played; the first column totals the row.
        </caption>
        <thead className="bg-accent text-accent-fg">
          <tr>
            <th
              scope="col"
              className="sticky left-0 z-10 min-w-52 border-r border-white/20 bg-accent px-3 py-2 text-left text-xs font-bold uppercase tracking-wider"
            >
              <span className="flex items-center justify-between gap-3">
                <span>Team</span>
                <span className="text-[10px] tracking-wider text-white/80">Total</span>
              </span>
            </th>
            {grid.teams.map((id) => {
              const name = nameOf(id)
              return (
                <th
                  key={id}
                  scope="col"
                  aria-label={name}
                  title={name}
                  className="min-w-16 border-l border-white/10 px-2 py-2 text-center text-xs font-bold uppercase tracking-wide"
                >
                  {getMember(id)?.abbreviation ?? id}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {grid.teams.map((rowId) => {
            const total = grid.totals.get(rowId) ?? { wins: 0, losses: 0, ties: 0 }
            const totalTone =
              total.wins > total.losses ? 'text-positive' : total.wins < total.losses ? 'text-negative' : 'text-muted'
            return (
              <tr key={rowId} className="group">
                <th
                  scope="row"
                  className="sticky left-0 z-[5] border-r border-border bg-surface px-3 py-1.5 text-left font-semibold group-hover:bg-surface-2"
                >
                  <span className="flex items-center justify-between gap-3">
                    <TeamCell ffuId={rowId} year={year} />
                    <span
                      className={`shrink-0 font-mono text-xs tabular-nums ${totalTone}`}
                      title={`${nameOf(rowId)} total all-play record`}
                    >
                      {recordLabel(total)}
                    </span>
                  </span>
                </th>
                {grid.teams.map((colId) => (
                  <Cell
                    key={colId}
                    rowId={rowId}
                    colId={colId}
                    rowName={nameOf(rowId)}
                    colName={nameOf(colId)}
                    record={grid.records.get(rowId)?.get(colId)}
                  />
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
