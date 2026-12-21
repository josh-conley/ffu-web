import { Link } from 'react-router-dom'
import type { SeasonTeam } from '@/data'
import { managerName, teamName } from '@/selectors'

/**
 * A team as the site names it: the season's team name, with the manager under it (a link to their
 * history). When the team has no name of its own the manager IS its name, so it isn't said twice.
 */
export function TeamLabel({ team, linked = true }: { team: SeasonTeam; linked?: boolean }) {
  const manager = managerName(team.managerId, team)
  const showManager = team.teamName !== null
  return (
    <span className="flex min-w-0 flex-col leading-tight">
      <span className="truncate font-semibold">{teamName(team)}</span>
      {showManager &&
        (linked && team.managerId ? (
          <Link to={`/members/${team.managerId}`} className="truncate text-xs text-muted hover:text-accent-text hover:underline">
            {manager}
          </Link>
        ) : (
          <span className="truncate text-xs text-muted">{manager}</span>
        ))}
    </span>
  )
}

/** Just the manager, linked to their history. */
export function ManagerLink({ managerId, team }: { managerId: string | null; team?: Pick<SeasonTeam, 'ownerName'> }) {
  const name = managerName(managerId, team)
  if (!managerId) return <span className="text-muted">{name}</span>
  return (
    <Link to={`/members/${managerId}`} className="font-medium hover:text-accent-text hover:underline">
      {name}
    </Link>
  )
}
