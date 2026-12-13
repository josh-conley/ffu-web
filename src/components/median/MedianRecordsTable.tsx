import { useMemo } from 'react'
import { nameForYear } from '@/config'
import type { MedianRecordRow } from '@/selectors'
import { DataTable, type Column } from '../DataTable'
import { formatPoints, recordLabel } from '../format'
import { TeamLogo } from '../TeamLogo'

const pct = (r: { wins: number; losses: number; ties: number }): number => {
  const games = r.wins + r.losses + r.ties
  return games > 0 ? (r.wins + r.ties * 0.5) / games : 0
}

/** "+2" / "−1" / "—": places gained (positive) or lost going from the actual to the median table. */
function Movement({ row }: { row: MedianRecordRow }) {
  const moved = row.actualRank - row.rank
  if (moved === 0) return <span className="text-muted">—</span>
  return moved > 0 ? (
    <span className="font-semibold text-positive">+{moved}</span>
  ) : (
    <span className="font-semibold text-negative">−{-moved}</span>
  )
}

function buildColumns(year: string): Column<MedianRecordRow>[] {
  const name = (r: MedianRecordRow) => nameForYear(r.memberId, year) ?? r.memberId
  return [
    { key: 'rank', header: '#', align: 'right', sortValue: (r) => r.rank, render: (r) => <span className="font-semibold">{r.rank}</span> },
    {
      key: 'team',
      header: 'Team',
      sortValue: name,
      render: (r) => (
        <span className="flex items-center gap-2">
          <TeamLogo ffuId={r.memberId} />
          <span className="font-semibold max-sm:max-w-36 sm:whitespace-nowrap">{name(r)}</span>
        </span>
      ),
    },
    { key: 'combined', header: 'With Median', title: 'Head-to-head plus the weekly game against the league median', sortValue: (r) => pct(r.combined), render: (r) => <span className="font-semibold">{recordLabel(r.combined)}</span> },
    { key: 'actual', header: 'Actual', title: 'The real head-to-head record', sortValue: (r) => pct(r.actual), render: (r) => recordLabel(r.actual) },
    { key: 'median', header: 'Vs Median', title: 'The median game alone: beat the league median that week or not', sortValue: (r) => pct(r.vsMedian), render: (r) => recordLabel(r.vsMedian) },
    { key: 'actualRank', header: 'Actual #', align: 'right', title: 'Place on the actual record (win% then points for)', sortValue: (r) => r.actualRank, render: (r) => r.actualRank },
    { key: 'move', header: '+/−', align: 'right', title: 'Places gained or lost with the median game', sortValue: (r) => r.actualRank - r.rank, render: (r) => <Movement row={r} /> },
    { key: 'pf', header: 'PF', align: 'right', title: 'Points For', sortValue: (r) => r.pointsFor, render: (r) => formatPoints(r.pointsFor) },
  ]
}

export function MedianRecordsTable({ rows, year }: { rows: MedianRecordRow[]; year: string }) {
  const columns = useMemo(() => buildColumns(year), [year])
  return <DataTable columns={columns} rows={rows} getRowKey={(r) => r.memberId} initialSort={{ key: 'rank', dir: 'asc' }} />
}
