import type { SeasonData, TeamRecord } from '@/empire/data/types'
import { addRecords } from './records'
import { teamLineages, type Tenure } from './members'
import { championOf, playoffTeams } from './placements'
import { seasonTeamName } from './names'

/** A franchise: one roster slot, which keeps its players and picks while managers come and go. */
export interface Franchise {
  rosterId: number
  /** What it's called now (its name in the latest season, see teamLabel). */
  name: string
  /** Who has run it, oldest first; the last is the current manager. */
  managers: Tenure[]
  /** Every other name it has had, oldest first, with its seasons. */
  formerNames: { name: string; years: string[] }[]
  /** Sleeper's W-L, summed over every season (median games included). */
  record: TeamRecord
  titles: string[]
  playoffApps: number
}

const ZERO: TeamRecord = { wins: 0, losses: 0, ties: 0 }

/** Every name a roster has had, in order, with its seasons. */
function namesOf(seasons: readonly SeasonData[], rosterId: number): { name: string; years: string[] }[] {
  const out: { name: string; years: string[] }[] = []
  for (const s of seasons) {
    const team = s.teams.find((t) => t.rosterId === rosterId)
    const name = team ? seasonTeamName(s.year, team) : null
    if (!name) continue
    const entry = out.find((n) => n.name === name)
    if (entry) entry.years.push(s.year)
    else out.push({ name, years: [s.year] })
  }
  return out
}

/** The league's franchises, alphabetical by current name: the Members page's twelve. */
export function franchises(seasons: readonly SeasonData[]): Franchise[] {
  const ordered = [...seasons].sort((a, b) => a.year.localeCompare(b.year))
  return teamLineages(ordered)
    .map((l) => {
      const mine = ordered.flatMap((s) => s.teams.filter((t) => t.rosterId === l.rosterId).map((team) => ({ season: s, team })))
      return {
        rosterId: l.rosterId,
        name: l.name,
        managers: l.tenures,
        formerNames: namesOf(ordered, l.rosterId).filter((n) => n.name !== l.name),
        record: mine.reduce((r, { team }) => addRecords(r, team.record), ZERO),
        titles: mine.filter(({ season }) => championOf(season) === l.rosterId).map(({ season }) => season.year),
        playoffApps: mine.filter(({ season }) => playoffTeams(season).has(l.rosterId)).length,
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name))
}
