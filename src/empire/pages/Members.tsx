import { useMemo } from 'react'
import type { SeasonData } from '@/empire/data'
import { Async } from '@/empire/components/Async'
import { H1 } from '@/empire/components/controls'
import { FranchiseCard } from '@/empire/components/FranchiseCard'
import { useAllSeasons } from '@/empire/hooks/useData'
import { franchises } from '@/empire/selectors'

function FranchiseGrid({ seasons }: { seasons: SeasonData[] }) {
  const list = useMemo(() => franchises(seasons), [seasons])
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {list.map((f) => (
        <FranchiseCard key={f.rosterId} franchise={f} />
      ))}
    </div>
  )
}

/**
 * The league by franchise: the twelve teams, which outlive their managers, each with everyone who
 * has run it and every name it has had. A manager's own history is a click away (their name).
 */
export function Members() {
  const all = useAllSeasons()
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className={H1}>Members</h1>
        <p className="text-sm text-muted">The twelve franchises and everyone who has run them. A new member takes over an existing team.</p>
      </div>
      <Async state={all}>{(seasons) => <FranchiseGrid seasons={seasons} />}</Async>
    </div>
  )
}
