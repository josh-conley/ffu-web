import { Link } from 'react-router-dom'
import type { SeasonData } from '@/empire/data'
import { Async } from '@/empire/components/Async'
import { Champions } from '@/empire/components/Champions'
import { H1, H2, LINK } from '@/empire/components/controls'
import { CompactStandings } from '@/empire/components/CompactStandings'
import { WeekGames } from '@/empire/components/WeekGames'
import { failed } from '@/empire/hooks/useAsyncData'
import { useAllSeasons, useSeason, useSeasons } from '@/empire/hooks/useData'
import { championOf, defaultWeek, isPlayoffWeek, rosterName, weekLabel, weekStatus } from '@/empire/selectors'
import { PlayoffCenter } from '@/empire/components/PlayoffCenter'
import { empirePath } from '@/empire/paths'

const STATUS_LINE: Record<string, string> = { live: 'In progress', final: 'Final', upcoming: 'Coming up' }

/** The latest season at a glance: in a playoff week, its brackets; otherwise its week's games. */
function LatestSeason({ season }: { season: SeasonData }) {
  const week = defaultWeek(season)
  const champion = championOf(season)
  if (isPlayoffWeek(season, week)) return <PlayoffCenter season={season} week={week} />
  return (
    <section className="space-y-4" aria-labelledby="this-week">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="this-week" className="text-lg font-extrabold uppercase tracking-tight">
          {season.year} · {weekLabel(season, week)}
        </h2>
        <span className="text-sm text-muted">{season.status === 'complete' && champion !== null ? `Champion: ${rosterName(season, champion)}` : STATUS_LINE[weekStatus(season, week)]}</span>
      </div>
      <WeekGames season={season} week={week} />
      <p className="text-sm">
        <Link className={LINK} to={empirePath(`/matchups?year=${season.year}`)}>
          Every week of {season.year} →
        </Link>
      </p>
    </section>
  )
}

export function Home() {
  const seasons = useSeasons()
  const latestYear = seasons.data?.at(-1)?.year
  const latest = useSeason(latestYear)
  const all = useAllSeasons()
  return (
    <div className="space-y-10">
      <h1 className={H1}>FFU Empire League</h1>
      <Async state={seasons.error ? failed<SeasonData>(seasons.error) : latest}>{(s) => <LatestSeason season={s} />}</Async>
      <Async state={latest}>
        {(s) => (
          <section className="space-y-3" aria-labelledby="standings">
            <h2 id="standings" className={H2}>
              {s.year} standings
            </h2>
            <CompactStandings season={s} />
          </section>
        )}
      </Async>
      <section className="space-y-3" aria-labelledby="champions">
        <h2 id="champions" className={H2}>
          Champions
        </h2>
        <Async state={all}>{(list) => <Champions seasons={list} />}</Async>
      </section>
    </div>
  )
}
