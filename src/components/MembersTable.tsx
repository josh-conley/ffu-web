import { Link } from 'react-router-dom'
import { FaTrophy } from 'react-icons/fa'
import { formatPoints, ordinal, recordLabel, yearRuns } from '@/lib/format'
import type { ManagerCareer } from '@/selectors'

const TH = 'px-3 py-2 text-left text-xs font-bold uppercase tracking-wide'
const TD = 'px-3 py-2 whitespace-nowrap'
const NUM = `${TD} text-right font-mono tabular-nums`

/**
 * Everyone who has managed in the league, current members first: their team (its name in their
 * latest season), who they are, and their Sleeper username, then their record.
 */
export function MembersTable({ careers }: { careers: ManagerCareer[] }) {
  const ordered = [...careers].sort((a, b) => Number(b.active) - Number(a.active))
  return (
    <div className="overflow-x-auto border border-border bg-surface shadow-sm">
      <table className="min-w-full text-sm">
        <thead className="bg-accent text-accent-fg">
          <tr>
            <th className={TH}>Team</th>
            <th className={TH}>Member</th>
            <th className={TH}>Username</th>
            <th className={TH}>Years</th>
            <th className={`${TH} text-right`}>Seasons</th>
            <th className={`${TH} text-right`}>W-L</th>
            <th className={`${TH} text-right`}>PF / season</th>
            <th className={`${TH} text-right`}>Playoffs</th>
            <th className={`${TH} text-right`}>Titles</th>
            <th className={`${TH} text-right`}>Best</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {ordered.map((c) => (
            <tr key={c.managerId} className={c.active ? '' : 'text-muted'}>
              <td className={`${TD} font-semibold ${c.active ? 'text-text' : ''}`}>{c.latestTeamName}</td>
              <td className={TD}>
                <Link to={`/members/${c.managerId}`} className="font-semibold text-text hover:text-accent-text hover:underline">
                  {c.name}
                </Link>
                {!c.active && <span className="ml-2 text-[10px] font-bold uppercase tracking-wide">Former</span>}
              </td>
              <td className={TD}>{c.sleeperName}</td>
              <td className={`${TD} font-mono`}>{yearRuns(c.seasons.map((s) => s.year))}</td>
              <td className={NUM}>{c.seasons.length}</td>
              <td className={NUM}>{recordLabel(c.record)}</td>
              <td className={NUM}>{formatPoints(c.pointsFor / c.seasons.length)}</td>
              <td className={NUM}>{c.playoffApps}</td>
              <td className={NUM}>
                {c.titles > 0 ? (
                  <span className="inline-flex items-center gap-1 font-bold text-notable">
                    <FaTrophy aria-hidden className="size-3" /> {c.titles}
                  </span>
                ) : (
                  0
                )}
              </td>
              <td className={NUM}>{c.bestFinish === null ? '—' : ordinal(c.bestFinish)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
