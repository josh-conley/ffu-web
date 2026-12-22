import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { SeasonData } from '@/empire/data'
import { Async } from '@/empire/components/Async'
import { H1, H2, LINK } from '@/empire/components/controls'
import { HeadToHeadTable } from '@/empire/components/HeadToHeadTable'
import { MemberSeasons } from '@/empire/components/MemberSeasons'
import { useAllSeasons } from '@/empire/hooks/useData'
import { formatPoints, ordinal, recordLabel, yearRuns } from '@/empire/lib/format'
import { headToHead, managerCareers, type ManagerCareer } from '@/empire/selectors'
import { NotFound } from './NotFound'
import { empirePath } from '@/empire/paths'

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-border bg-surface px-3 py-2 shadow-sm">
      <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="font-mono text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

function Summary({ c }: { c: ManagerCareer }) {
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
      <Stat label="Seasons" value={`${c.seasons.length} · ${yearRuns(c.seasons.map((s) => s.year))}`} />
      <Stat label="W-L" value={recordLabel(c.record)} />
      <Stat label="Head-to-head" value={recordLabel(c.h2h)} />
      <Stat label="Titles" value={String(c.titles)} />
      <Stat label="Playoffs" value={`${c.playoffApps} of ${c.seasons.length}`} />
      <Stat label="Best finish" value={c.bestFinish === null ? '—' : ordinal(c.bestFinish)} />
    </dl>
  )
}

function MemberBody({ seasons, managerId }: { seasons: SeasonData[]; managerId: string }) {
  const career = useMemo(() => managerCareers(seasons).find((c) => c.managerId === managerId), [seasons, managerId])
  const h2h = useMemo(() => headToHead(seasons, managerId), [seasons, managerId])
  if (!career) return <NotFound />
  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm">
          <Link className={LINK} to={empirePath('/members')}>
            ← Members
          </Link>
        </p>
        <h1 className={`${H1} mt-2`}>{career.name}</h1>
        <p className="mt-1 text-sm text-muted">
          {career.sleeperName} on Sleeper · {career.active ? 'current member' : 'former member'} · {formatPoints(career.pointsFor)} points all-time
        </p>
      </div>
      <Summary c={career} />
      <section className="space-y-3" aria-labelledby="seasons">
        <h2 id="seasons" className={H2}>
          Season by season
        </h2>
        <MemberSeasons seasons={career.seasons} />
      </section>
      <section className="space-y-3" aria-labelledby="h2h">
        <h2 id="h2h" className={H2}>
          Head-to-head
        </h2>
        <p className="text-sm text-muted">Every game against each manager, by who ran the other team at the time. Median games have no opponent and aren&apos;t counted.</p>
        <HeadToHeadTable rows={h2h} />
      </section>
    </div>
  )
}

/** One manager's history: every season, and their record against everyone they've played. */
export function MemberDetail() {
  const { managerId = '' } = useParams()
  const all = useAllSeasons()
  return <Async state={all}>{(seasons) => <MemberBody seasons={seasons} managerId={managerId} />}</Async>
}
