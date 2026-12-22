import type { SeasonData, SeasonSummary } from '@/empire/data'
import { weekLabel } from '@/empire/selectors'
import { SELECT } from './controls'

export function SeasonSelect({ seasons, year, onChange }: { seasons: readonly SeasonSummary[]; year: string; onChange: (year: string) => void }) {
  return (
    <label className="flex min-w-0 max-w-full items-center gap-2 text-sm font-semibold text-muted">
      Season
      <select className={SELECT} value={year} onChange={(e) => onChange(e.target.value)}>
        {[...seasons].reverse().map((s) => (
          <option key={s.year} value={s.year}>
            {s.year}
          </option>
        ))}
      </select>
    </label>
  )
}

export function WeekSelect({ season, weeks, week, onChange }: { season: SeasonData; weeks: readonly number[]; week: number; onChange: (week: number) => void }) {
  return (
    <label className="flex min-w-0 max-w-full items-center gap-2 text-sm font-semibold text-muted">
      Week
      <select className={SELECT} value={week} onChange={(e) => onChange(Number(e.target.value))}>
        {weeks.map((w) => (
          <option key={w} value={w}>
            {weekLabel(season, w)}
          </option>
        ))}
      </select>
    </label>
  )
}
