import type { Draft, DraftPick, SeasonData } from '@/data'
import { draftManager, isTraded, pickLabel, teamLabel, teamOf } from '@/selectors'
import { PosBadge } from './positions'
import { ManagerLink } from './ManagerLink'

const TH = 'px-3 py-2 text-left text-xs font-bold uppercase tracking-wide'
const TD = 'px-3 py-2 whitespace-nowrap'

/** Who ran a team at the draft: whoever made most of its picks (in 2019 two managers swapped teams after the startup), else that season's manager. */
const drafterOf = (season: SeasonData, draft: Draft, rosterId: number) => draftManager(draft, rosterId) ?? teamOf(season, rosterId).managerId

/** A team as of the draft: its name that season, else its drafter's Sleeper name. */
function teamAtDraft(season: SeasonData, draft: Draft, rosterId: number): string {
  if (!season.teams.some((t) => t.rosterId === rosterId)) return `Roster ${rosterId}`
  return teamLabel(season.year, teamOf(season, rosterId), drafterOf(season, draft, rosterId))
}

function PickRow({ season, draft, pick }: { season: SeasonData; draft: Draft; pick: DraftPick }) {
  return (
    <tr className={pick.round % 2 === 0 ? 'bg-surface-2/40' : ''}>
      <td className={`${TD} font-mono tabular-nums`}>{pickLabel(pick)}</td>
      <td className={`${TD} text-right font-mono text-muted tabular-nums`}>{pick.overall}</td>
      <td className={`${TD} font-semibold`}>{pick.player.name}</td>
      <td className={TD}>
        <PosBadge pos={pick.player.position} />
      </td>
      <td className={`${TD} text-muted`}>{pick.player.nflTeam ?? '—'}</td>
      <td className={TD}>
        {teamAtDraft(season, draft, pick.rosterId)}
        {isTraded(pick) && <span className="ml-2 text-xs text-accent-text">via {teamAtDraft(season, draft, pick.originalRosterId)}</span>}
      </td>
      <td className={TD}>
        <ManagerLink managerId={drafterOf(season, draft, pick.rosterId)} />
      </td>
    </tr>
  )
}

/**
 * The draft pick by pick. "Via" marks a pick made with another team's pick (traded). Managers are
 * whoever ran the team at the time of the draft, which isn't always that season's manager.
 */
export function DraftTable({ season, draft, picks }: { season: SeasonData; draft: Draft; picks: DraftPick[] }) {
  return (
    <div className="overflow-x-auto border border-border bg-surface shadow-sm">
      <table className="min-w-full text-sm">
        <thead className="bg-accent text-accent-fg">
          <tr>
            <th className={TH}>Pick</th>
            <th className={`${TH} text-right`}>Overall</th>
            <th className={TH}>Player</th>
            <th className={TH}>Pos</th>
            <th className={TH}>NFL</th>
            <th className={TH}>Team</th>
            <th className={TH}>Manager</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {picks.map((p) => (
            <PickRow key={p.overall} season={season} draft={draft} pick={p} />
          ))}
        </tbody>
      </table>
    </div>
  )
}
