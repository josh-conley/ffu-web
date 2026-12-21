import { useMemo } from 'react'
import type { Draft, SeasonData, SeasonDrafts as SeasonDraftsData, SeasonSummary } from '@/data'
import { Async } from '@/components/Async'
import { H1, SELECT, segButton } from '@/components/controls'
import { DraftTable } from '@/components/DraftTable'
import { DraftBoard } from '@/components/draft/DraftBoard'
import { SeasonSelect } from '@/components/Pickers'
import { both, failed } from '@/hooks/useAsyncData'
import { useDrafts, useSeason } from '@/hooks/useData'
import { useUpdateUrlParams, useUrlState } from '@/hooks/useUrlState'
import { useYearParam } from '@/hooks/useYearParam'
import { draftTitle, teamWithUsername } from '@/selectors'
import { formatDate } from '@/lib/format'

const VIEWS = [
  { id: 'board', label: 'Board' },
  { id: 'list', label: 'List' },
] as const

/** Board or list, as on ffu-web. Kept in the URL (?view=list), so either is linkable. */
function ViewToggle({ value, onChange }: { value: string; onChange: (v: string) => void }) {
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

function DraftPicker({ drafts, value, onChange }: { drafts: Draft[]; value: string; onChange: (id: string) => void }) {
  if (drafts.length < 2) return null
  return (
    <div role="group" aria-label="Draft" className="flex gap-1">
      {drafts.map((d) => (
        <button key={d.id} type="button" aria-pressed={d.id === value} className={segButton(d.id === value)} onClick={() => onChange(d.id)}>
          {draftTitle(d)}
        </button>
      ))}
    </div>
  )
}

function TeamFilter({ season, value, onChange }: { season: SeasonData; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm font-semibold text-muted">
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

/** One draft: a line about it, then its picks as a board or a list. */
function DraftView({ season, draft, view, team }: { season: SeasonData; draft: Draft; view: 'board' | 'list'; team: string }) {
  const picks = useMemo(() => draft.picks.filter((p) => team === '' || p.rosterId === Number(team)), [draft, team])
  const body =
    draft.picks.length === 0 ? <p className="text-muted">No picks yet.</p> : view === 'board' ? <DraftBoard season={season} draft={draft} /> : <DraftTable season={season} draft={draft} picks={picks} />
  return (
    <>
      <p className="text-sm text-muted">
        {draftTitle(draft)} · {draft.rounds} rounds, {draft.format}
        {draft.startTime !== null && ` · ${formatDate(draft.startTime)}`}
        {!draft.complete && ' · not complete'}
      </p>
      {body}
    </>
  )
}

function SeasonDrafts({ season, drafts, seasons }: { season: SeasonData; drafts: Draft[]; seasons: SeasonSummary[] }) {
  const update = useUpdateUrlParams()
  const [draftId] = useUrlState('draft', drafts[0]?.id ?? '')
  const [team, setTeam] = useUrlState('team', '')
  const [rawView, setView] = useUrlState('view', 'board')
  const view = rawView === 'list' ? 'list' : 'board'
  const draft = drafts.find((d) => d.id === draftId) ?? drafts[0]
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <SeasonSelect seasons={seasons} year={season.year} onChange={(year) => update({ year, draft: null, team: null })} />
        <DraftPicker drafts={drafts} value={draft?.id ?? ''} onChange={(id) => update({ draft: id, team: null })} />
        <ViewToggle value={view} onChange={setView} />
        {view === 'list' && <TeamFilter season={season} value={team} onChange={setTeam} />}
      </div>
      {draft ? <DraftView season={season} draft={draft} view={view} team={team} /> : <p className="text-muted">No draft in {season.year}.</p>}
    </div>
  )
}

/** Every draft: the 2019 startup that built the rosters, and a rookie draft each year since. */
export function Drafts() {
  const { seasons, year, error } = useYearParam()
  const season = useSeason(year)
  const drafts = useDrafts(year)
  const state = error ? failed<[SeasonData, SeasonDraftsData]>(error) : both(season, drafts)
  return (
    <div className="space-y-6">
      <h1 className={H1}>Drafts</h1>
      <Async state={state}>{([s, d]) => seasons && <SeasonDrafts season={s} drafts={d.drafts} seasons={seasons} />}</Async>
    </div>
  )
}
