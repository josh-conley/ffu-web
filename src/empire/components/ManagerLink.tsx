import { Link } from 'react-router-dom'
import type { SeasonTeam } from '@/data'
import { managerName } from '@/selectors'

/** A manager by name, linked to their history (a vacant or unregistered team isn't a link). */
export function ManagerLink({ managerId, team }: { managerId: string | null; team?: Pick<SeasonTeam, 'ownerName'> }) {
  const name = managerName(managerId, team)
  if (!managerId) return <span className="text-muted">{name}</span>
  return (
    <Link to={`/members/${managerId}`} className="font-semibold hover:text-accent-text hover:underline">
      {name}
    </Link>
  )
}
