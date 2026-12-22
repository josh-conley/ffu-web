import { FaTrophy } from 'react-icons/fa'
import { ordinal } from '@/empire/lib/format'

/** A team's finish: champion, its final place, "Playoffs" while it's still alive, else a dash. */
export function Finish({ place, playoffs, champion }: { place: number | null; playoffs: boolean; champion: boolean }) {
  if (champion)
    return (
      <span className="inline-flex items-center gap-1.5 font-bold text-notable">
        <FaTrophy aria-hidden /> Champion
      </span>
    )
  if (place !== null) return <span className={playoffs ? 'font-semibold' : 'text-muted'}>{ordinal(place)}</span>
  return playoffs ? <span className="text-xs font-semibold uppercase text-positive">Playoffs</span> : <span className="text-muted">—</span>
}
