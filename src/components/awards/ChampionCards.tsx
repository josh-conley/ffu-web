import { FaTrophy } from 'react-icons/fa6'
import { nameForYear } from '@/config'
import type { LeagueFinal } from '@/selectors'
import { LEAGUE_STYLES } from '../leagues'
import { TeamLink } from '../TeamLink'
import { formatPoints, recordLabel } from '../format'

const teamName = (memberId: string, year: string) => nameForYear(memberId, year) ?? memberId

/** One card per league with a champion that season: the headline of the yearbook. */
export function ChampionCards({ leagues, year }: { leagues: readonly LeagueFinal[]; year: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {leagues.map(({ tier, champion, runnerUp }) => {
        if (champion === undefined) return null
        const style = LEAGUE_STYLES[tier]
        return (
          <section key={tier} className="border border-border bg-surface shadow-sm">
            <h3 className={`flex items-center gap-2 px-3 py-2 text-sm font-bold uppercase tracking-wide ${style.solidHeader}`}>
              <FaTrophy aria-hidden />
              {style.label} Champion
            </h3>
            <div className="space-y-2 p-4">
              <TeamLink ffuId={champion.team.memberId} logoSize={40} className="gap-3">
                <span className="text-lg font-bold leading-tight">{teamName(champion.team.memberId, year)}</span>
              </TeamLink>
              <p className="text-sm text-muted">
                {recordLabel(champion.team.record)} · {formatPoints(champion.team.points.for)} PF
              </p>
              {runnerUp !== undefined && (
                <p className="flex flex-wrap items-center gap-1 text-xs text-muted">
                  <span>Runner-up:</span>
                  <TeamLink ffuId={runnerUp.team.memberId} logoSize={16} tight className="gap-1.5">
                    <span className="font-medium text-text">{teamName(runnerUp.team.memberId, year)}</span>
                  </TeamLink>
                </p>
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}
