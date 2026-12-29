import type { ReactNode } from 'react'
import { CUP_ACCENT, getMember } from '@/config'
import type { Tier } from '@/config/types'
import { cupFinish, cupRunRank, type CareerEfficiency, type CareerStats, type CupCareer, type GameTypes, type SeasonFinish } from '@/selectors'
import type { Column } from '@/components/DataTable'
import { CUP_HARDWARE, HARDWARE } from '@/components/hardware'
import { LEAGUE_STYLES } from '@/components/leagues'
import { TeamLink } from '@/components/TeamLink'
import { formatPoints, recordLabel } from '@/components/format'

// Column definitions for the All-Time Stats page, mirroring the old site's Career Statistics
// table. Split into small group builders to stay within the file/function line caps; the page
// just composes them. Tier colors come only from LEAGUE_STYLES (DRY).

const games = (c: CareerStats) => c.wins + c.losses + c.ties
const dash = <span className="text-muted">—</span>
const f1 = (n: number) => n.toFixed(1) // ranks (not a point value)

/** Point differential, signed and color-coded (green positive, red negative). */
function diffCell(c: CareerStats): ReactNode {
  const d = c.pointsFor - c.pointsAgainst
  const tone = d > 0 ? 'text-positive' : d < 0 ? 'text-negative' : 'text-muted'
  return (
    <span className={`font-medium ${tone}`}>
      {d >= 0 ? '+' : ''}
      {formatPoints(d)}
    </span>
  )
}

/** A right-aligned numeric column; `fmt` formats the extracted value (also used for sorting). */
function numCol(
  key: string,
  header: string,
  get: (c: CareerStats) => number,
  fmt: (n: number) => ReactNode = (n) => n,
): Column<CareerStats> {
  return { key, header, align: 'right', sortValue: get, render: (c) => fmt(get(c)) }
}

function identityColumns(): Column<CareerStats>[] {
  return [
    {
      key: 'team',
      header: 'Team',
      sortValue: (c) => getMember(c.memberId)?.name ?? c.memberId,
      render: (c) => {
        const member = getMember(c.memberId)
        return (
          // Mobile: logo + abbreviation so the pinned column stays narrow; desktop shows the full
          // name. Either way the label is the full name, since "STA" alone means nothing read aloud.
          <TeamLink ffuId={c.memberId} label={member?.name ?? c.memberId}>
            <span className="font-medium sm:hidden">{member?.abbreviation ?? '?'}</span>
            <span className="hidden font-medium whitespace-nowrap sm:inline">{member?.name ?? c.memberId}</span>
          </TeamLink>
        )
      },
    },
    numCol('seasons', 'Seasons', (c) => c.seasons),
    { key: 'record', header: 'Record', align: 'right', sortValue: (c) => c.wins, render: (c) => `${c.wins}-${c.losses}${c.ties > 0 ? `-${c.ties}` : ''}` },
    numCol('winpct', 'Win%', (c) => c.winPct, (n) => `${(n * 100).toFixed(1)}%`),
  ]
}

/** Playoff W-L from the games (the playoffs plus the 3rd/5th Place games); dashes with the postseason off. */
function playoffRecColumn(counted: boolean): Column<CareerStats> {
  return {
    key: 'playoffRec',
    header: 'Playoff Rec',
    title: 'Won-lost in the playoffs and the 3rd and 5th Place games. Switch Postseason on to see it.',
    align: 'right',
    sortValue: (c) => (counted ? c.playoffWins : 0),
    render: (c) => (counted && (c.playoffWins || c.playoffLosses) ? `${c.playoffWins}-${c.playoffLosses}` : dash),
  }
}

function scoringColumns(): Column<CareerStats>[] {
  return [
    numCol('pf', 'Points For', (c) => c.pointsFor, formatPoints),
    numCol('pa', 'Points Agst', (c) => c.pointsAgainst, formatPoints),
    { key: 'diff', header: 'Point Diff', align: 'right', sortValue: (c) => c.pointsFor - c.pointsAgainst, render: diffCell },
    numCol('ppg', 'Avg PPG', (c) => (games(c) ? c.pointsFor / games(c) : 0), (n) => n.toFixed(2)),
    numCol('high', 'High Game', (c) => c.careerHighGame ?? 0, (n) => (n ? formatPoints(n) : dash)),
    numCol('low', 'Low Game', (c) => c.careerLowGame ?? 0, (n) => (n ? formatPoints(n) : dash)),
  ]
}

function renderTiers(c: CareerStats): ReactNode {
  const cells: [Tier, number][] = [
    ['PREMIER', c.premierSeasons],
    ['MASTERS', c.mastersSeasons],
    ['NATIONAL', c.nationalSeasons],
  ]
  return (
    <span className="inline-flex justify-end gap-1.5 tabular-nums">
      {cells.map(([tier, n]) => (
        <span key={tier} className={n > 0 ? `font-semibold ${LEAGUE_STYLES[tier].text}` : 'text-muted'} title={`${LEAGUE_STYLES[tier].label}: ${n}`}>
          {n}
        </span>
      ))}
    </span>
  )
}

/** A finish column: one tier-colored icon per qualifying season (year on hover), or a dash. */
function placementCol(key: string, header: string, icon: ReactNode, match: (f: SeasonFinish) => boolean, title?: string): Column<CareerStats> {
  return {
    key,
    header,
    title,
    align: 'center',
    sortValue: (c) => c.finishes.filter(match).length,
    render: (c) => {
      const hits = c.finishes.filter(match).sort((a, b) => a.year.localeCompare(b.year))
      if (hits.length === 0) return dash
      return (
        <span className="inline-flex flex-wrap items-center justify-center gap-0.5">
          {hits.map((f, i) => (
            <span key={i} className={LEAGUE_STYLES[f.tier].text} title={`${LEAGUE_STYLES[f.tier].label} ${f.year}`}>
              {icon}
            </span>
          ))}
        </span>
      )
    },
  }
}

// Tiers sort: Premier first, then Masters, then National as tiebreakers.
const tiersSort = (c: CareerStats) => c.premierSeasons * 10_000 + c.mastersSeasons * 100 + c.nationalSeasons

function finishColumns(): Column<CareerStats>[] {
  const { title, second, third, pennant, last } = HARDWARE
  return [
    placementCol('titles', '1st', <title.icon size={13} />, title.match, 'League champion'),
    placementCol('second', '2nd', <second.icon size={13} />, second.match),
    placementCol('third', '3rd', <third.icon size={14} />, third.match),
    placementCol('pennants', 'Div', <pennant.icon size={15} />, pennant.match, 'Division winner (best regular-season record in their division) — divisions exist in Sleeper seasons (2021+) only'),
    placementCol('last', 'Last', <last.icon size={14} />, last.match),
    { key: 'tiers', header: 'Tiers', align: 'right', sortValue: tiersSort, render: renderTiers },
    numCol('avgRank', 'Avg Rank', (c) => c.averageSeasonRank ?? 99, (n) => (n < 99 ? f1(n) : dash)),
  ]
}

/** Career prize winnings (Sleeper era 2021+ — ESPN years had no tracked prizes). */
function winningsColumn(winnings: Map<string, number>): Column<CareerStats> {
  return {
    key: 'winnings',
    header: 'Winnings',
    title: 'Prize money won from the games switched on: regular season (division titles, most points, weekly high scores, cross-union/cross-league prizes), postseason (league placements) and FFU Cup purses. Tracked from 2021 on (ESPN era had no prizes). During a season, weekly high scores count as each week is played; season-long prizes count once the regular season ends, placements after the playoffs.',
    align: 'right',
    sortValue: (c) => winnings.get(c.memberId) ?? 0,
    render: (c) => {
      const w = winnings.get(c.memberId) ?? 0
      return w > 0 ? `$${w.toLocaleString('en-US')}` : dash
    },
  }
}

/** Lineup-efficiency column (Sleeper era only — members without lineup data show a dash). */
function efficiencyColumn(eff: Map<string, CareerEfficiency>): Column<CareerStats> {
  return {
    key: 'eff',
    header: 'Lineup Eff',
    title: 'Started points as a % of the best possible lineup each week — Sleeper era (2021+) only',
    align: 'right',
    sortValue: (c) => eff.get(c.memberId)?.efficiency ?? 0,
    render: (c) => {
      const e = eff.get(c.memberId)
      return e ? `${(e.efficiency * 100).toFixed(1)}%` : dash
    },
  }
}

/** "Best Cup" text: how far their best run went, with the Cup record on hover; "(alive)" while it's still going. */
function cupBestCell(c: CupCareer | undefined): ReactNode {
  if (!c) return dash
  const { best } = c
  const alive = !best.out && !best.champion
  return (
    <span className="whitespace-nowrap" title={`${best.year} · Cup record ${recordLabel(c)}`}>
      {cupFinish(best)}
      {alive && <span className="text-muted"> (alive)</span>}
    </span>
  )
}

/** FFU Cup titles (one diamond per title, year on hover) and the furthest run. */
function cupColumns(cup: Map<string, CupCareer>): Column<CareerStats>[] {
  const Icon = CUP_HARDWARE.icon
  return [
    {
      key: 'cupTitles',
      header: 'Cup',
      title: CUP_HARDWARE.label,
      align: 'center',
      sortValue: (c) => cup.get(c.memberId)?.titles.length ?? 0,
      render: (c) => {
        const titles = cup.get(c.memberId)?.titles ?? []
        if (titles.length === 0) return dash
        return (
          <span className="inline-flex flex-wrap items-center justify-center gap-0.5">
            {titles.map((year) => (
              <span key={year} title={`FFU Cup ${year}`} style={{ color: CUP_ACCENT }}>
                <Icon size={13} />
              </span>
            ))}
          </span>
        )
      },
    },
    {
      key: 'cupBest',
      header: 'Best Cup',
      title: 'Furthest run in the FFU Cup (hover for the year and Cup record)',
      sortValue: (c) => {
        const best = cup.get(c.memberId)?.best
        return best ? cupRunRank(best) : -1
      },
      render: (c) => cupBestCell(cup.get(c.memberId)),
    },
  ]
}

// Default left-to-right order (Team is pinned first); users can drag to a custom order on top of it.
const DEFAULT_ORDER = [
  'team', 'seasons', 'tiers', 'upr', 'avgRank', 'winpct', 'record', 'playoffRec',
  'pf', 'pa', 'diff', 'ppg', 'high', 'low', 'eff', 'winnings', 'titles', 'second', 'third', 'pennants', 'last',
  'cupTitles', 'cupBest',
]

/**
 * `types` are the games counted. A column that belongs to one kind of game shows dashes while that
 * kind is off (Josh, 2026-12-29): Avg UPR the regular season's, Playoff Rec the postseason's, the
 * Cup columns the Cup's. Finishes and titles are season results and always show. The record,
 * points, high/low, Lineup Eff and Winnings arrive already counted over `types`.
 */
export function buildColumns(
  upr: Map<string, number>,
  eff: Map<string, CareerEfficiency>,
  winnings: Map<string, number>,
  cup: Map<string, CupCareer>,
  types: GameTypes,
): Column<CareerStats>[] {
  const shownUpr = types.has('regular') ? upr : new Map<string, number>()
  const all = [
    ...identityColumns(),
    playoffRecColumn(types.has('postseason')),
    ...cupColumns(types.has('cup') ? cup : new Map<string, CupCareer>()),
    ...scoringColumns(),
    ...finishColumns(),
    efficiencyColumn(eff),
    winningsColumn(winnings),
    { key: 'upr', header: 'Avg UPR', align: 'right' as const, sortValue: (c: CareerStats) => shownUpr.get(c.memberId) ?? 0, render: (c: CareerStats) => shownUpr.get(c.memberId)?.toFixed(2) ?? dash },
  ]
  const byKey = new Map(all.map((c) => [c.key, c]))
  return DEFAULT_ORDER.map((k) => byKey.get(k)).filter((c): c is Column<CareerStats> => Boolean(c))
}
