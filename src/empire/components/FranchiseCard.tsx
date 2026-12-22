import { FaTrophy } from 'react-icons/fa'
import type { Franchise } from '@/empire/selectors'
import { recordLabel, yearRuns, yearSpan } from '@/empire/lib/format'
import { ManagerLink } from './ManagerLink'
import { managerName, sleeperName } from '@/empire/selectors'

const LABEL = 'text-[11px] font-bold uppercase tracking-wide text-muted'

/** Who has run the franchise, in order: name (to their history), username and years; the current one marked. */
function Managers({ managers }: { managers: Franchise['managers'] }) {
  return (
    <ol className="space-y-1 text-sm">
      {managers.map((t, i) => {
        const current = i === managers.length - 1
        const username = t.managerId ? sleeperName(t.managerId) : undefined
        return (
          <li key={`${t.firstYear}-${t.managerId}`} className="flex flex-wrap items-baseline gap-x-2">
            <ManagerLink managerId={t.managerId} />
            {username && username !== managerName(t.managerId) && <span className="text-xs text-muted">{username}</span>}
            <span className="font-mono text-xs text-muted">{yearSpan(t.firstYear, t.lastYear)}</span>
            {current && <span className="bg-surface-2 px-1 text-[10px] font-bold uppercase text-muted">Now</span>}
          </li>
        )
      })}
    </ol>
  )
}

/** One franchise: its name now, titles and record, everyone who has run it, and what it used to be called. */
export function FranchiseCard({ franchise: f }: { franchise: Franchise }) {
  return (
    <article aria-label={f.name} className="space-y-3 border border-border bg-surface p-4 shadow-sm">
      <header className="space-y-1">
        <h3 className="text-lg font-extrabold leading-tight">{f.name}</h3>
        <p className="text-sm text-muted">
          <span className="font-mono text-text">{recordLabel(f.record)}</span> all-time · {f.playoffApps} playoff {f.playoffApps === 1 ? 'trip' : 'trips'}
        </p>
        {f.titles.length > 0 && (
          <p className="flex items-center gap-1.5 text-sm font-bold text-notable">
            <FaTrophy aria-hidden /> {f.titles.length === 1 ? 'Champion' : `${f.titles.length}× champion`} {f.titles.join(', ')}
          </p>
        )}
      </header>
      <section>
        <h4 className={LABEL}>Managers</h4>
        <Managers managers={f.managers} />
      </section>
      {f.formerNames.length > 0 && (
        <section>
          <h4 className={LABEL}>Former names</h4>
          <ul className="text-sm">
            {f.formerNames.map((n) => (
              <li key={n.name}>
                {n.name} <span className="font-mono text-xs text-muted">{yearRuns(n.years)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}
