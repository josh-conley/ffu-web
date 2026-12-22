import type { SeasonData } from '@/empire/data'
import { teamWithUsername } from '@/empire/selectors'
import { SELECT, segButton } from '@/empire/components/controls'

// The Drafts page's controls: which draft, board or list, and (in the list) whose picks.

const VIEWS = [
  { id: 'board', label: 'Board' },
  { id: 'list', label: 'List' },
] as const

/** Board or list, as on ffu-web. Kept in the URL (?view=list), so either is linkable. */
export function ViewToggle({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div role="group" aria-label="View" className="flex gap-1">
      {VIEWS.map((v) => (
        <button key={v.id} type="button" aria-pressed={v.id === value} className={segButton(v.id === value)} onClick={() => onChange(v.id)}>
          {v.label}
        </button>
      ))}
    </div>
  )
}

export interface DraftOption {
  id: string
  label: string
}

/** Which of the season's drafts to show; nothing to pick when there's only one. */
export function DraftPicker({ options, value, onChange }: { options: DraftOption[]; value: string; onChange: (id: string) => void }) {
  if (options.length < 2) return null
  return (
    <div role="group" aria-label="Draft" className="flex flex-wrap gap-1">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={o.id === value} className={segButton(o.id === value)} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function TeamFilter({ season, value, onChange }: { season: SeasonData; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex min-w-0 max-w-full items-center gap-2 text-sm font-semibold text-muted">
      Team
      <select className={SELECT} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">All teams</option>
        {season.teams.map((t) => (
          <option key={t.rosterId} value={String(t.rosterId)}>
            {teamWithUsername(season.year, t)}
          </option>
        ))}
      </select>
    </label>
  )
}
