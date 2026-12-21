import { useMemo } from 'react'
import { Async } from '@/components/Async'
import { H1, H2 } from '@/components/controls'
import { Lineage } from '@/components/Lineage'
import { MembersTable } from '@/components/MembersTable'
import { useAllSeasons } from '@/hooks/useData'
import { managerCareers, teamLineages } from '@/selectors'
import type { SeasonData } from '@/data'

function MembersBody({ seasons }: { seasons: SeasonData[] }) {
  const careers = useMemo(() => managerCareers(seasons), [seasons])
  const lineages = useMemo(() => teamLineages(seasons), [seasons])
  return (
    <div className="space-y-10">
      <section className="space-y-3" aria-labelledby="managers">
        <h2 id="managers" className={H2}>
          Every manager
        </h2>
        <MembersTable careers={careers} />
        <p className="text-xs text-muted">W-L includes the weekly game against the league median. Playoffs counts trips to the winners bracket.</p>
      </section>
      <section className="space-y-3" aria-labelledby="teams">
        <h2 id="teams" className={H2}>
          Teams
        </h2>
        <p className="text-sm text-muted">Each of the twelve teams, by its name now, and who has run it. A new manager takes over an existing team; when a second-chance draft is held, those rosters, plus those of any existing members who opt in, are pooled and redrafted.</p>
        <Lineage lineages={lineages} />
      </section>
    </div>
  )
}

/** Everyone who has managed in the Empire, and every team's line of managers. */
export function Members() {
  const all = useAllSeasons()
  return (
    <div className="space-y-6">
      <h1 className={H1}>Members</h1>
      <Async state={all}>{(seasons) => <MembersBody seasons={seasons} />}</Async>
    </div>
  )
}
