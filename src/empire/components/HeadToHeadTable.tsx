import { formatPoints, recordLabel } from '@/empire/lib/format'
import { winPct, type HeadToHeadRow } from '@/empire/selectors'
import { ManagerLink } from './ManagerLink'

const TH = 'px-3 py-2 text-left text-xs font-bold uppercase tracking-wide'
const TD = 'px-3 py-2 whitespace-nowrap'
const NUM = `${TD} text-right font-mono tabular-nums`

/** A manager against each opponent they've played, most-played first. */
export function HeadToHeadTable({ rows }: { rows: HeadToHeadRow[] }) {
  const games = (r: HeadToHeadRow) => r.record.wins + r.record.losses + r.record.ties
  const sorted = [...rows].sort((a, b) => games(b) - games(a) || winPct(b.record) - winPct(a.record))
  return (
    <div className="overflow-x-auto border border-border bg-surface shadow-sm">
      <table className="min-w-full text-sm">
        <thead className="bg-accent text-accent-fg">
          <tr>
            <th className={TH}>Opponent</th>
            <th className={`${TH} text-right`}>Games</th>
            <th className={`${TH} text-right`}>W-L</th>
            <th className={`${TH} text-right`}>Playoffs</th>
            <th className={`${TH} text-right`}>PF</th>
            <th className={`${TH} text-right`}>PA</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {sorted.map((r) => (
            <tr key={r.opponentId}>
              <td className={TD}>
                <ManagerLink managerId={r.opponentId} />
              </td>
              <td className={NUM}>{games(r)}</td>
              <td className={`${NUM} ${r.record.wins > r.record.losses ? 'text-positive' : r.record.wins < r.record.losses ? 'text-negative' : ''}`}>{recordLabel(r.record)}</td>
              <td className={`${NUM} text-muted`}>{games({ ...r, record: r.playoffs }) > 0 ? recordLabel(r.playoffs) : '—'}</td>
              <td className={NUM}>{formatPoints(r.pointsFor)}</td>
              <td className={`${NUM} text-muted`}>{formatPoints(r.pointsAgainst)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
