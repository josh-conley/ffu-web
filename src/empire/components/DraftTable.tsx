import type { Draft, DraftPick, SeasonData } from '@/empire/data'
import { drafterOf, isTraded, pickLabel, teamAtDraft, teamOf } from '@/empire/selectors'
import { PosBadge } from './PosBadge'
import { TeamName } from './TeamName'

const TH = 'px-3 py-2 text-left text-xs font-bold uppercase tracking-wide'
const TD = 'px-3 py-2 whitespace-nowrap'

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
        <TeamName season={season} team={teamOf(season, pick.rosterId)} managerId={drafterOf(season, draft, pick.rosterId)} bold={false} />
        {isTraded(pick) && <span className="ml-2 text-xs text-accent">via {teamAtDraft(season, draft, pick.originalRosterId)}</span>}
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
