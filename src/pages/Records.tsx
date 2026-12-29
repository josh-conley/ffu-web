import { useMemo } from 'react'
import { getMember, nameForYear } from '@/config'
import { useCareerData } from '@/hooks/useLeagueData'
import { useUrlState } from '@/hooks/useUrlState'
import { useGameTypes } from '@/hooks/useGameTypes'
import { useFilters, type FilterDef } from '@/hooks/useFilters'
import { buildRecordBook, cupGames, type MatchupRecord, type TeamGameRecord } from '@/selectors'
import { DataTable, type Column } from '@/components/DataTable'
import { FilterBar } from '@/components/FilterBar'
import { GameTypeToggles } from '@/components/GameTypeToggles'
import { SELECT } from '@/components/controls'
import { LEAGUE_STYLES } from '@/components/leagues'
import { GameWhen } from '@/components/GameWhen'
import { TeamCell } from '@/components/TeamCell'
import { TeamLink } from '@/components/TeamLink'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { ErrorMessage } from '@/components/ErrorMessage'
import { formatPoints } from '@/components/format'

type Ranked<T> = T & { rank: number }
type TeamMode = 'highest' | 'lowest' | 'highLoss' | 'highLow'
type MatchupMode = 'blowout' | 'closest' | 'highCombined' | 'lowCombined'
type AnyRecord = TeamGameRecord | MatchupRecord

const TIER_OPTIONS = (['PREMIER', 'MASTERS', 'NATIONAL'] as const).map((t) => ({ value: t, label: LEAGUE_STYLES[t].label }))

/** In this league: either team's, for a Cup game between two. */
const inLeague = (r: AnyRecord, tier: string): boolean => ('tiers' in r ? r.tiers.some((t) => t === tier) : r.tier === tier)

/** The When cell: a Cup game names the Cup round, and only one league's badge if it's one league's. */
function RecordWhen({ r }: { r: AnyRecord }) {
  const cup = r.type === 'cup'
  const tier = 'tiers' in r && r.tiers[0] !== r.tiers[1] ? undefined : r.tier
  return <GameWhen year={r.year} tier={tier} week={r.week} round={cup ? `Cup ${r.round ?? ''}` : r.round} />
}

const rowKey = (r: AnyRecord) => `${r.type}-${r.year}-${r.tier}-${r.week}-${'teams' in r ? (r.teams[0]?.memberId ?? '') : r.memberId}`

/** Does a record involve this member? Matchups check both teams; a team-game record is the scorer's. */
const involvesMember = (r: AnyRecord, id: string): boolean =>
  'teams' in r ? r.teams.some((t) => t.memberId === id) : r.memberId === id

const MODES = [
  { key: 'highest', label: 'Highest Scores', kind: 'team' },
  { key: 'lowest', label: 'Lowest Scores', kind: 'team' },
  { key: 'highLoss', label: 'Highest Score in a Loss', kind: 'team' },
  // A team's floor: its lowest score of a regular season, one row per team-season (selectors/records).
  { key: 'highLow', label: 'Highest Low Scores', kind: 'season' },
  { key: 'blowout', label: 'Biggest Blowouts', kind: 'matchup' },
  { key: 'closest', label: 'Closest Games', kind: 'matchup' },
  { key: 'highCombined', label: 'Highest Combined', kind: 'matchup' },
  { key: 'lowCombined', label: 'Lowest Combined', kind: 'matchup' },
] as const

const TEAM_MODES = MODES.filter((m) => m.kind === 'team')
const SEASON_MODES = MODES.filter((m) => m.kind === 'season')
const MATCHUP_MODES = MODES.filter((m) => m.kind === 'matchup')

function rank<T>(rows: T[]): Ranked<T>[] {
  return rows.map((row, i) => ({ ...row, rank: i + 1 }))
}

function teamColumns(): Column<Ranked<TeamGameRecord>>[] {
  return [
    { key: 'rank', header: '#', render: (r) => r.rank, sortValue: (r) => r.rank },
    { key: 'team', header: 'Team', render: (r) => <TeamCell ffuId={r.memberId} year={r.year} /> },
    { key: 'score', header: 'Score', align: 'right', render: (r) => formatPoints(r.score), sortValue: (r) => r.score },
    { key: 'opp', header: 'Opponent', render: (r) => `${nameForYear(r.opponentId, r.year) ?? r.opponentId} (${formatPoints(r.opponentScore)})` },
    { key: 'season', header: 'When', render: (r) => <RecordWhen r={r} /> },
  ]
}

function matchupColumns(mode: MatchupMode): Column<Ranked<MatchupRecord>>[] {
  const isCombined = mode === 'highCombined' || mode === 'lowCombined'
  const metric: Column<Ranked<MatchupRecord>> = isCombined
    ? { key: 'combined', header: 'Total', align: 'right', render: (r) => formatPoints(r.combined), sortValue: (r) => r.combined }
    : { key: 'margin', header: 'Margin', align: 'right', render: (r) => formatPoints(r.margin), sortValue: (r) => r.margin }
  return [
    { key: 'rank', header: '#', render: (r) => r.rank, sortValue: (r) => r.rank },
    {
      key: 'matchup',
      header: 'Matchup',
      render: (r) => (
        <span className="flex flex-col gap-0.5">
          {r.teams.map((t) => (
            <span key={t.memberId} className={`flex items-center gap-2 ${t.memberId === r.winnerId ? 'font-semibold' : ''}`}>
              <TeamLink ffuId={t.memberId} logoSize={20} tight>
                {nameForYear(t.memberId, r.year) ?? t.memberId}
              </TeamLink>
              <span className="font-mono tabular-nums text-muted">{formatPoints(t.score)}</span>
            </span>
          ))}
        </span>
      ),
    },
    metric,
    { key: 'season', header: 'When', render: (r) => <RecordWhen r={r} /> },
  ]
}

export function Records() {
  const { seasons, tournaments, loading, error } = useCareerData()
  const [mode, setMode] = useUrlState('record', 'highest')
  const active = MODES.find((m) => m.key === mode) ?? MODES[0]
  const { types, toggle } = useGameTypes()

  const cups = useMemo(() => cupGames(seasons ?? [], tournaments), [seasons, tournaments])
  const book = useMemo(() => (seasons ? buildRecordBook(seasons, { types, cups }) : undefined), [seasons, types, cups])
  const teamCols = useMemo(() => teamColumns(), [])
  const matchupCols = useMemo(() => matchupColumns(mode as MatchupMode), [mode])

  const yearOptions = useMemo(
    () => [...new Set((seasons ?? []).map((s) => s.year))].sort().reverse().map((y) => ({ value: y, label: y })),
    [seasons],
  )
  const memberOptions = useMemo(() => {
    const ids = new Set<string>()
    for (const s of seasons ?? []) for (const t of s.teams) ids.add(t.memberId)
    return [...ids].map((id) => ({ value: id, label: getMember(id)?.name ?? id })).sort((a, b) => a.label.localeCompare(b.label))
  }, [seasons])

  const filterDefs = useMemo<FilterDef<AnyRecord>[]>(
    () => [
      { key: 'tier', label: 'League', options: TIER_OPTIONS, predicate: inLeague },
      { key: 'year', label: 'Year', options: yearOptions, predicate: (r, v) => r.year === v },
      { key: 'member', label: 'Team', options: memberOptions, predicate: (r, v) => involvesMember(r, v) },
    ],
    [yearOptions, memberOptions],
  )

  // Stable reference to the active leaderboard's rows (book arrays are pre-sorted, full lists).
  const activeRows = useMemo<AnyRecord[]>(() => {
    if (!book) return []
    if (active.kind !== 'matchup') return teamRows(book, active.key as TeamMode)
    return matchupRows(book, active.key as MatchupMode)
  }, [book, active.kind, active.key])
  const { rows: filtered, values, setValue, clear, activeCount } = useFilters(filterDefs, activeRows)
  const tableKey = active.key + JSON.stringify(values) + [...types].join()

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold uppercase tracking-tight">Records</h1>
      <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">Record</span>
          <select className={`${SELECT} w-full sm:w-56`} value={active.key} onChange={(e) => setMode(e.target.value)} aria-label="Record type">
            <optgroup label="Single Game">
              {TEAM_MODES.map((m) => (
                <option key={m.key} value={m.key}>{m.label}</option>
              ))}
            </optgroup>
            <optgroup label="Season">
              {SEASON_MODES.map((m) => (
                <option key={m.key} value={m.key}>{m.label}</option>
              ))}
            </optgroup>
            <optgroup label="Matchups">
              {MATCHUP_MODES.map((m) => (
                <option key={m.key} value={m.key}>{m.label}</option>
              ))}
            </optgroup>
          </select>
        </label>
        <GameTypeToggles types={types} onToggle={toggle} />
        <FilterBar defs={filterDefs} values={values} onChange={setValue} onClear={clear} activeCount={activeCount} />
      </div>

      {loading && <LoadingSpinner />}
      {error && <ErrorMessage error={error} />}
      {book &&
        (filtered.length === 0 ? (
          <p className="text-muted">{active.kind === 'season' && !types.has('regular') ? 'A floor is a regular-season record: switch Regular season on to see them.' : 'No records match these filters.'}</p>
        ) : active.kind !== 'matchup' ? (
          // safe: activeRows (and so `filtered`) are team-game records in this mode
          <DataTable key={tableKey} columns={teamCols} rows={rank(filtered as TeamGameRecord[])} getRowKey={rowKey} pageSize={15} />
        ) : (
          <DataTable key={tableKey} columns={matchupCols} rows={rank(filtered as MatchupRecord[])} getRowKey={rowKey} pageSize={15} />
        ))}
    </div>
  )
}

function teamRows(book: ReturnType<typeof buildRecordBook>, mode: TeamMode): TeamGameRecord[] {
  switch (mode) {
    case 'highest':
      return book.highestGames
    case 'lowest':
      return book.lowestGames
    case 'highLoss':
      return book.highestInLoss
    case 'highLow':
      return book.highestFloors
  }
}

function matchupRows(book: ReturnType<typeof buildRecordBook>, mode: MatchupMode): MatchupRecord[] {
  switch (mode) {
    case 'blowout':
      return book.biggestBlowouts
    case 'closest':
      return book.closestGames
    case 'highCombined':
      return book.highestCombined
    case 'lowCombined':
      return book.lowestCombined
  }
}
