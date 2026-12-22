import type { SeasonData, SeasonTeam } from '@/empire/data'
import { teamLabel, teamUsername } from '@/empire/selectors'
import { ManagerHover } from './ManagerHover'

/**
 * A team as the site shows it: its name that season with its manager's Sleeper username in
 * parentheses, "Ham Steamers (JoshC94)". A team with no name already shows the username, so it
 * isn't repeated. The username (or that name) opens the manager's hover card, unless `hover` is
 * off: inside a button (a matchup card), where a link would be a control inside a control.
 * `managerId` overrides whose team it is, for a draft made before it changed hands.
 */
export function TeamName({ season, team, managerId = team.managerId, hover = true, bold = true }: { season: SeasonData; team: SeasonTeam; managerId?: string | null; hover?: boolean; bold?: boolean }) {
  const label = teamLabel(season.year, team, managerId)
  const username = teamUsername(season.year, team, managerId)
  const name = <span className={bold ? 'font-semibold' : ''}>{label}</span>
  if (!username) return hover && managerId ? <ManagerHover managerId={managerId}>{name}</ManagerHover> : name
  const user = hover && managerId ? <ManagerHover managerId={managerId}>({username})</ManagerHover> : <>({username})</>
  return (
    <span>
      {name} <span className="text-xs font-normal text-muted">{user}</span>
    </span>
  )
}
