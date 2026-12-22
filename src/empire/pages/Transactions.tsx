import { useMemo, useState } from 'react'
import type { SeasonData, SeasonSummary, SeasonTransactions, TransactionType } from '@/empire/data'
import { Async } from '@/empire/components/Async'
import { BUTTON, H1, SELECT } from '@/empire/components/controls'
import { SeasonSelect } from '@/empire/components/Pickers'
import { TransactionItem } from '@/empire/components/TransactionItem'
import { both, failed } from '@/empire/hooks/useAsyncData'
import { usePlayers, useSeason, useSecondChanceDrafts, useTransactions } from '@/empire/hooks/useData'
import { usePickValues } from '@/empire/hooks/usePickValues'
import { useUpdateUrlParams, useUrlState } from '@/empire/hooks/useUrlState'
import { useYearParam } from '@/empire/hooks/useYearParam'
import { TRANSACTION_TYPE_LABEL, teamWithUsername, transactionEntries } from '@/empire/selectors'

const PAGE = 50
const TYPES = Object.keys(TRANSACTION_TYPE_LABEL) as TransactionType[]

function Filters({ season, team, type, onChange }: { season: SeasonData; team: string; type: string; onChange: (key: string, v: string | null) => void }) {
  return (
    <>
      <label className="flex min-w-0 max-w-full items-center gap-2 text-sm font-semibold text-muted">
        Team
        <select className={SELECT} value={team} onChange={(e) => onChange('team', e.target.value || null)}>
          <option value="">All teams</option>
          {season.teams.map((t) => (
            <option key={t.rosterId} value={String(t.rosterId)}>
              {teamWithUsername(season.year, t)}
            </option>
          ))}
        </select>
      </label>
      <label className="flex min-w-0 max-w-full items-center gap-2 text-sm font-semibold text-muted">
        Type
        <select className={SELECT} value={type} onChange={(e) => onChange('type', e.target.value || null)}>
          <option value="">All types</option>
          {TYPES.map((t) => (
            <option key={t} value={t}>
              {TRANSACTION_TYPE_LABEL[t]}
            </option>
          ))}
        </select>
      </label>
    </>
  )
}

function Log({ season, data, seasons }: { season: SeasonData; data: SeasonTransactions; seasons: SeasonSummary[] }) {
  const update = useUpdateUrlParams()
  const [team] = useUrlState('team', '')
  const [type] = useUrlState('type', '')
  const [shown, setShown] = useState(PAGE)
  const entries = useMemo(() => {
    const picked = data.transactions.filter((t) => (team === '' || t.rosterIds.includes(Number(team))) && (type === '' || t.type === type))
    return transactionEntries(picked)
  }, [data, team, type])
  const visible = entries.slice(0, shown)
  const ids = useMemo(() => [...new Set(visible.flatMap((e) => e.transactions.flatMap((t) => t.players.map((p) => p.playerId))))], [visible])
  const players = usePlayers(ids)
  const picks = useMemo(() => visible.flatMap((e) => e.transactions.flatMap((t) => t.picks)), [visible])
  const valueOf = usePickValues(picks)
  const secondChanceOn = useSecondChanceDrafts().data?.find((d) => d.year === season.year)?.appliedOn ?? null
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <SeasonSelect seasons={seasons} year={season.year} onChange={(year) => update({ year, team: null })} />
        <Filters season={season} team={team} type={type} onChange={(k, v) => update({ [k]: v })} />
      </div>
      <p className="text-sm text-muted">
        {entries.length} {entries.length === 1 ? 'entry' : 'entries'}, newest first. Offseason moves are filed under week 1. A commissioner&apos;s moves on one day are grouped,
        such as a second-chance draft applied in Sleeper.
      </p>
      {players.data && (
        <ol className="divide-y divide-border border border-border bg-surface shadow-sm">
          {visible.map((e) => (
            <TransactionItem key={e.id} season={season} entry={e} players={players.data!} valueOf={valueOf} secondChanceOn={secondChanceOn} />
          ))}
        </ol>
      )}
      {shown < entries.length && (
        <button type="button" className={BUTTON} onClick={() => setShown((n) => n + PAGE)}>
          Show more
        </button>
      )}
    </div>
  )
}

/** A season's trades, waiver claims, free-agent moves and commissioner moves. */
export function Transactions() {
  const { seasons, year, error } = useYearParam()
  const season = useSeason(year)
  const tx = useTransactions(year)
  const state = error ? failed<[SeasonData, SeasonTransactions]>(error) : both(season, tx)
  return (
    <div className="space-y-6">
      <h1 className={H1}>Transactions</h1>
      <Async state={state}>{([s, t]) => seasons && <Log key={s.year} season={s} data={t} seasons={seasons} />}</Async>
    </div>
  )
}
