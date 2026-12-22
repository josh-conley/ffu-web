import { useMemo } from 'react'
import type { Draft, SeasonData, SeasonDrafts as SeasonDraftsData, SeasonSummary, SecondChanceDraft } from '@/empire/data'
import { Async } from '@/empire/components/Async'
import { H1 } from '@/empire/components/controls'
import { DraftTable } from '@/empire/components/DraftTable'
import { DraftBoard } from '@/empire/components/draft/DraftBoard'
import { DraftPicker, TeamFilter, ViewToggle, type DraftOption } from '@/empire/components/draft/DraftControls'
import { SecondChanceView } from '@/empire/components/draft/SecondChanceView'
import { SeasonSelect } from '@/empire/components/Pickers'
import { both, failed } from '@/empire/hooks/useAsyncData'
import { useDrafts, useSeason, useSecondChanceDrafts } from '@/empire/hooks/useData'
import { useUpdateUrlParams, useUrlState } from '@/empire/hooks/useUrlState'
import { useYearParam } from '@/empire/hooks/useYearParam'
import { draftTitle } from '@/empire/selectors'
import { formatDate } from '@/empire/lib/format'

/** The option id for a season's second-chance draft (Sleeper drafts use their own ids). */
const SECOND_CHANCE = 'second-chance'

/** One Sleeper draft: a line about it, then its picks as a board or a list. */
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

/** The season's drafts as options, in the order they happened: a second-chance draft comes before the rookie draft. */
function draftOptions(drafts: Draft[], secondChance: SecondChanceDraft | undefined): DraftOption[] {
  const sleeper = drafts.map((d) => ({ id: d.id, label: draftTitle(d) }))
  return secondChance ? [{ id: SECOND_CHANCE, label: 'Second-chance draft' }, ...sleeper] : sleeper
}

/** The chosen draft: the second-chance one when picked, else the Sleeper one. */
function Content({ season, draft, secondChance, view, team }: { season: SeasonData; draft: Draft | undefined; secondChance: SecondChanceDraft | undefined; view: 'board' | 'list'; team: string }) {
  if (secondChance) return <SecondChanceView season={season} draft={secondChance} view={view} />
  if (draft) return <DraftView season={season} draft={draft} view={view} team={team} />
  return <p className="text-muted">No draft in {season.year}.</p>
}

interface SeasonDraftsProps {
  season: SeasonData
  drafts: Draft[]
  secondChance: SecondChanceDraft | undefined
  seasons: SeasonSummary[]
}

function SeasonDrafts({ season, drafts, secondChance, seasons }: SeasonDraftsProps) {
  const update = useUpdateUrlParams()
  const [draftId] = useUrlState('draft', drafts[0]?.id ?? '')
  const [team, setTeam] = useUrlState('team', '')
  const [rawView, setView] = useUrlState('view', 'board')
  const view = rawView === 'list' ? 'list' : 'board'
  const showSecondChance = draftId === SECOND_CHANCE && secondChance !== undefined
  const draft = drafts.find((d) => d.id === draftId) ?? drafts[0]
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <SeasonSelect seasons={seasons} year={season.year} onChange={(year) => update({ year, draft: null, team: null })} />
        <DraftPicker options={draftOptions(drafts, secondChance)} value={showSecondChance ? SECOND_CHANCE : (draft?.id ?? '')} onChange={(id) => update({ draft: id, team: null })} />
        <ViewToggle value={view} onChange={setView} />
        {view === 'list' && !showSecondChance && <TeamFilter season={season} value={team} onChange={setTeam} />}
      </div>
      <Content season={season} draft={draft} secondChance={showSecondChance ? secondChance : undefined} view={view} team={team} />
    </div>
  )
}

/** Every draft: the 2019 startup, a rookie draft each year, and the second-chance drafts. */
export function Drafts() {
  const { seasons, year, error } = useYearParam()
  const season = useSeason(year)
  const drafts = useDrafts(year)
  const secondChance = useSecondChanceDrafts()
  const state = error ? failed<[SeasonData, SeasonDraftsData]>(error) : both(season, drafts)
  return (
    <div className="space-y-6">
      <h1 className={H1}>Drafts</h1>
      <Async state={state}>
        {([s, d]) => seasons && <SeasonDrafts season={s} drafts={d.drafts} secondChance={secondChance.data?.find((sc) => sc.year === s.year)} seasons={seasons} />}
      </Async>
    </div>
  )
}
