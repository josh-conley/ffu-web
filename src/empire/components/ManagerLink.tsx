import { Link } from 'react-router-dom'
import type { SeasonTeam } from '@/empire/data'
import { managerName } from '@/empire/selectors'
import { empirePath } from '@/empire/paths'

/** A manager by name, linked to their history (a vacant or unregistered team isn't a link). */
export function ManagerLink({ managerId, team }: { managerId: string | null; team?: Pick<SeasonTeam, 'ownerName'> }) {
  const name = managerName(managerId, team)
  if (!managerId) return <span className="text-muted">{name}</span>
  return (
    <Link to={empirePath(`/members/${managerId}`)} className="font-semibold hover:text-accent hover:underline">
      {name}
    </Link>
  )
}
