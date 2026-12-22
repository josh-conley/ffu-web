import type { SeasonData, SeasonSummary } from '@/data'
import { Async } from '@/components/Async'
import { PlayoffBrackets } from '@/components/PlayoffBrackets'
import { H1, segButton } from '@/components/controls'
import { SeasonSelect } from '@/components/Pickers'
import { StandingsTable } from '@/components/StandingsTable'
import { failed } from '@/hooks/useAsyncData'
import { useSeason } from '@/hooks/useData'
import { useUrlState } from '@/hooks/useUrlState'
import { useYearParam } from '@/hooks/useYearParam'
import { defaultStandingsOrder, type StandingsOrder } from '@/selectors'

const ORDERS: { id: StandingsOrder; label: string }[] = [
  { id: 'finish', label: 'Final' },
  { id: 'record', label: 'Seeds' },
]

function SeasonStandings({ season, seasons, setYear }: { season: SeasonData; seasons: SeasonSummary[]; setYear: (y: string) => void }) {
  const [raw, setOrder] = useUrlState('order', defaultStandingsOrder(season))
  const order: StandingsOrder = raw === 'record' ? 'record' : 'finish'
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <SeasonSelect seasons={seasons} year={season.year} onChange={setYear} />
        <div role="group" aria-label="Order" className="flex gap-1">
          {ORDERS.map((o) => (
            <button key={o.id} type="button" aria-pressed={order === o.id} className={segButton(order === o.id)} onClick={() => setOrder(o.id)}>
              {o.label}
            </button>
          ))}
        </div>
      </div>
      <StandingsTable season={season} order={order} />
      <p className="text-xs text-muted">
        W-L counts the weekly game against the league median, as Sleeper does. Seeds follow the bylaws: the top two division champions are 1 and 2, the other division
        champion and the best three remaining records are 3–6, and everyone else follows by record (ties on points). Before the regular season ends, that&apos;s the
        seeding if it ended today.
      </p>
      <PlayoffBrackets season={season} />
    </div>
  )
}

export function Standings() {
  const { seasons, year, setYear, error } = useYearParam()
  const season = useSeason(year)
  return (
    <div className="space-y-6">
      <h1 className={H1}>Standings</h1>
      <Async state={error ? failed<SeasonData>(error) : season}>{(s) => seasons && <SeasonStandings season={s} seasons={seasons} setYear={setYear} />}</Async>
    </div>
  )
}
