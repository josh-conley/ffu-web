import { FaCrown } from 'react-icons/fa'
import type { SeasonData } from '@/empire/data'
import { repeatBid, rosterName, sleeperName, teamOf } from '@/empire/selectors'

/**
 * The home page's playoff headline about the defending champion: a second title in a row ends the
 * league. Loud while the bid is alive, a quiet line once it's over either way.
 */
export function RepeatWatch({ season, champion }: { season: SeasonData; champion: number }) {
  const bid = repeatBid(season, champion)
  const managerId = teamOf(season, champion).managerId
  const name = rosterName(season, champion)
  // Unless the team goes by the username already ("Jacamart"), as in the bracket's rows.
  const username = managerId ? sleeperName(managerId) : undefined
  const last = Number(season.year) - 1
  if (bid === 'out') {
    return (
      <p className="flex items-center gap-2 text-sm text-muted">
        <FaCrown aria-hidden className="shrink-0 text-notable" />
        {name}, the {last} champion, is out: no back-to-back, so the league goes on.
      </p>
    )
  }
  return (
    <div className="flex items-center gap-4 border-2 border-accent bg-surface px-4 py-3">
      <FaCrown aria-hidden className="size-8 shrink-0 text-notable" />
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-notable">{bid === 'repeated' ? 'Back-to-back' : 'Defending champion'}</p>
        <p className="font-extrabold">
          {name}
          {username && username !== name && <span className="ml-2 text-sm font-semibold text-muted">{username}</span>}
        </p>
        <p className="text-sm">
          {bid === 'repeated' ? `Won ${last} and ${season.year}: that ends the league.` : `Won ${last}. If they win again, the league ends.`}
        </p>
      </div>
    </div>
  )
}
