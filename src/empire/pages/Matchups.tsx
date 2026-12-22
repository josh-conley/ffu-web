import type { SeasonData, SeasonSummary } from '@/empire/data'
import { Async } from '@/empire/components/Async'
import { H1, segButton } from '@/empire/components/controls'
import { SeasonSelect, WeekSelect } from '@/empire/components/Pickers'
import { WeekGames } from '@/empire/components/WeekGames'
import { failed } from '@/empire/hooks/useAsyncData'
import { useSeason } from '@/empire/hooks/useData'
import { useUpdateUrlParams, useUrlState } from '@/empire/hooks/useUrlState'
import { useYearParam } from '@/empire/hooks/useYearParam'
import { defaultWeek, playedWeeks } from '@/empire/selectors'

function SeasonMatchups({ season, seasons }: { season: SeasonData; seasons: SeasonSummary[] }) {
  const weeks = playedWeeks(season)
  const [raw, setWeek] = useUrlState('week', String(defaultWeek(season)))
  const update = useUpdateUrlParams()
  const week = weeks.includes(Number(raw)) ? Number(raw) : defaultWeek(season)
  const i = weeks.indexOf(week)
  const step = (delta: number) => setWeek(String(weeks[i + delta]))
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <SeasonSelect seasons={seasons} year={season.year} onChange={(year) => update({ year, week: null })} />
        <WeekSelect season={season} weeks={weeks} week={week} onChange={(w) => setWeek(String(w))} />
        <div className="flex gap-1">
          <button type="button" className={segButton(false)} disabled={i <= 0} onClick={() => step(-1)} aria-label="Previous week">
            ‹
          </button>
          <button type="button" className={segButton(false)} disabled={i >= weeks.length - 1} onClick={() => step(1)} aria-label="Next week">
            ›
          </button>
        </div>
      </div>
      <WeekGames season={season} week={week} />
    </div>
  )
}

/** Every game in league history: pick a season and a week. */
export function Matchups() {
  const { seasons, year, error } = useYearParam()
  const season = useSeason(year)
  return (
    <div className="space-y-6">
      <h1 className={H1}>Matchups</h1>
      <Async state={error ? failed<SeasonData>(error) : season}>{(s) => seasons && <SeasonMatchups season={s} seasons={seasons} />}</Async>
    </div>
  )
}
