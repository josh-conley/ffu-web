import { useMemo, useState } from 'react'
import type { LiveSeasonData, SeasonData } from '@/data'
import type { Tier } from '@/config'
import { CUP_YEAR, tiersForYear } from '@/config'
import { useAllSeasons, useTournament } from '@/hooks/useLeagueData'
import { useUrlState } from '@/hooks/useUrlState'
import { useLiveWeek, type LiveWeek } from '@/hooks/useLiveWeek'
import { useDraftSchedules } from '@/hooks/useDraftSchedules'
import { asOfWeek, finishedWeekOnShow, isBracketTeam, leagueBrackets, LIVE_PLAYOFF_WEEKS, liveCupRounds, playoffsUnderway, seasonUpr, unionHighlight, upcomingYear, type BracketGame } from '@/selectors'
import { useLivePlayoffs } from '@/hooks/useLivePlayoffs'
import { usePlayoffSeeds } from '@/hooks/usePlayoffSeeds'
import { HomeUnionPanel } from '@/components/HomeUnionPanel'
import { ChampionsByLeague } from '@/components/ChampionsByLeague'
import { LatestChampions, type LatestChampion } from '@/components/LatestChampions'
import type { OpenGame } from '@/components/CurrentWeekMatchups'
import { HomeLiveSection, HomeLiveSectionPlaceholder, type LiveTier } from '@/components/HomeLiveSection'
import { homeWeekViews, type HomeWeekView } from '@/components/homeWeekViews'
import { LiveLineupModal } from '@/components/LiveLineupModal'
import { HomePlayoffs, HomePlayoffsPlaceholder } from '@/components/playoffs/HomePlayoffs'
import { UpcomingDrafts } from '@/components/UpcomingDrafts'
import { TIER_PRESTIGE } from '@/components/leagues'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { ErrorMessage } from '@/components/ErrorMessage'

const championOf = (season: SeasonData) => season.teams.find((t) => t.finalPlacement === 1)?.memberId

/**
 * While a week is live it leads the page (under the one-line Cup banner): it's what people come for
 * on a game day. It reads Sleeper, not the season files, so it renders as soon as its own data is in
 * rather than waiting on the history below.
 *
 * Gate on the DATA (not just inScope): inScope flips true as soon as the tiny nfl-state fetch
 * resolves, but the per-tier season fetches take longer — and can fail. Until they're in, a
 * placeholder holds the section's height so nothing below jumps; a failure leaves no section at all.
 */
function LiveBlock({ liveWeek, onOpen }: { liveWeek: LiveWeek; onOpen: (open: OpenGame) => void }) {
  const [view, setView] = useUrlState('week', 'final')
  const cup = useTournament(CUP_YEAR, liveWeek.inScope)
  const tiers = useMemo(
    () =>
      TIER_PRESTIGE.flatMap((tier) => {
        const data = liveWeek.byTier[tier]
        return data ? [{ tier, data }] : []
      }),
    [liveWeek.byTier],
  )
  const seasons = useMemo(() => tiers.map((t) => t.data), [tiers])
  // Tuesday, after Sleeper's rollover, the matchups show the week that just finished, with a tab
  // for the week now starting. A Cup round played in either week gets a tab of its own.
  const finished = tiers[0] && finishedWeekOnShow(tiers[0].data)
  const current = tiers[0]?.data.currentWeek ?? 0
  const views = useMemo(() => {
    const weeks = finished === undefined ? [current] : [finished, current]
    return homeWeekViews(current, finished, liveCupRounds(cup.data ?? undefined, seasons, weeks))
  }, [cup.data, seasons, finished, current])
  if (tiers.length === 0) return liveWeek.loading ? <HomeLiveSectionPlaceholder /> : null

  const shown = views.find((v) => v.id === view) ?? views[0]
  if (!shown) return null
  return (
    <HomeLiveSection
      {...viewContent(shown, tiers, seasons)}
      week={shown.week}
      final={shown.final}
      asOf={liveWeek.asOf}
      onOpen={onOpen}
      weekTabs={views.length > 1 ? { tabs: views, value: shown.id, onChange: setView } : undefined}
    />
  )
}

/** What a view puts in the section: a league week (a finished one read as of that week), or a Cup
 *  round, which reads the whole live season. */
function viewContent(view: HomeWeekView, tiers: LiveTier[], seasons: readonly LiveSeasonData[]) {
  if (view.kind === 'cup') return { tiers, cup: { round: view.round, seasons } }
  return { tiers: view.final ? tiers.map((t) => ({ ...t, data: asOfWeek(t.data, view.week) })) : tiers }
}

/**
 * Once the regular season is over, the playoffs take the live block's place: each league's seeds and
 * its two brackets, scored live from Sleeper. The standings (the seeds) are the news until the first
 * playoff game kicks off, the bracket after (the tab is in the URL, so either stays linkable).
 */
function PlayoffBlock({ onOpen }: { onOpen: (open: OpenGame) => void }) {
  const live = useLivePlayoffs({ poll: true })
  const seeds = usePlayoffSeeds(live.scope)
  const underway = useMemo(() => playoffsUnderway(Object.values(live.weeks).flat()), [live.weeks])
  const [view, setView] = useUrlState('playoffs', underway ? 'bracket' : 'standings')
  const [tier, setTier] = useUrlState('league', 'PREMIER')
  const leagues = useMemo(
    () =>
      seeds.leagues.map(({ tier, season, rows }) => ({
        tier,
        divisions: season.divisions ?? [],
        rows,
        brackets: leagueBrackets(rows, live.weeks[tier] ?? [], LIVE_PLAYOFF_WEEKS[0]!),
        upr: seasonUpr(season),
      })),
    [seeds.leagues, live.weeks],
  )
  const { scope } = live
  if (!scope) return null
  if (seeds.error) return <ErrorMessage error={seeds.error} />
  if (live.loading || seeds.loading || leagues.length === 0) return <HomePlayoffsPlaceholder />
  // A game's lineups are there once its week has come round: the one being played, or one before it.
  const lastWeek = scope.current ?? scope.done.at(-1)
  const canOpen = (g: BracketGame) => g.sides.every(isBracketTeam) && lastWeek !== undefined && g.week <= lastWeek
  const open = (tier: Tier, g: BracketGame) => {
    const id = scope.leagueIds[tier]
    const participants = g.sides.filter(isBracketTeam).map((s) => ({ memberId: s.memberId, score: s.score ?? 0 }))
    onOpen({ leagueIds: [id, id], year: scope.year, game: { week: g.week, isPlayoff: true, participants } })
  }
  return <HomePlayoffs year={scope.year} leagues={leagues} view={view === 'bracket' ? 'bracket' : 'standings'} onView={setView} tier={tier as Tier} onTier={setTier} canOpen={canOpen} onOpen={open} />
}

/** Last week's Around the Union panel — needs every season file, so it has its own loading state. */
function UnionPanel({ seasons, loading, year }: { seasons: SeasonData[]; loading: boolean; year: string | undefined }) {
  const union = useMemo(() => unionHighlight(seasons, year), [seasons, year])
  if (loading) return <LoadingSpinner label="Loading Around the Union…" />
  return <HomeUnionPanel highlight={union} />
}

/**
 * The champions views. Years that have a CHAMPION, which is not the same as years with data: the
 * season being played has a file from the day its leagues are created, but nobody wins it until the
 * playoffs are done — so counting it would head the page "2026 Champions" over three blank slots,
 * and open the Champions by Season table with an empty row. A season joins them once it has a winner.
 */
function Champions({ seasons, loading }: { seasons: SeasonData[]; loading: boolean }) {
  const { years, champions } = useMemo(() => {
    const champions = new Map<string, string>() // `${year}|${tier}` -> memberId
    const yearSet = new Set<string>()
    for (const s of seasons) {
      const id = championOf(s)
      if (!id) continue
      yearSet.add(s.year)
      champions.set(`${s.year}|${s.tier}`, id)
    }
    return { years: [...yearSet].sort().reverse(), champions }
  }, [seasons])
  const latest = years[0]
  const latestChampions: LatestChampion[] = useMemo(
    () => (latest ? tiersForYear(latest).map((tier: Tier) => ({ tier, memberId: champions.get(`${latest}|${tier}`) })) : []),
    [latest, champions],
  )

  return (
    <>
      {loading ? <LoadingSpinner label="Loading champions…" /> : latest && <LatestChampions year={latest} champions={latestChampions} />}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-widest text-muted">Champions by Season</h2>
        {loading ? <LoadingSpinner /> : <ChampionsByLeague years={years} champions={champions} />}
      </section>
    </>
  )
}

export function Overview() {
  const { data: seasons, loading, error } = useAllSeasons()
  // One nullable-unwrap for the whole page: every selector below takes the same array.
  const allSeasons = useMemo(() => seasons ?? [], [seasons])
  const liveWeek = useLiveWeek({ poll: true })
  const [open, setOpen] = useState<OpenGame | null>(null)
  // The season being played, from config — not `latest + 1`, which skips past it once it has a
  // data file of its own (see upcomingYear). Config answers without the season files, so the
  // drafts panel doesn't wait on them either.
  const nextYear = upcomingYear(allSeasons)
  const { schedules: draftSchedules } = useDraftSchedules(nextYear)
  const historyFailed = error !== undefined || (!loading && !seasons)

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-extrabold uppercase tracking-tight sm:text-3xl">Fantasy Football Union</h1>
      <LiveBlock liveWeek={liveWeek} onOpen={setOpen} />
      <PlayoffBlock onOpen={setOpen} />
      {historyFailed ? (
        <ErrorMessage error={error ?? 'No data'} />
      ) : (
        <UnionPanel seasons={allSeasons} loading={loading} year={nextYear} />
      )}
      <UpcomingDrafts year={nextYear} schedules={draftSchedules} />
      {!historyFailed && <Champions seasons={allSeasons} loading={loading} />}
      {open && (
        <LiveLineupModal
          leagueIds={open.leagueIds}
          year={open.year}
          week={open.game.week}
          memberIds={open.game.participants.map((p) => p.memberId) as [string, string]}
          scoreOf={(memberId) => open.game.participants.find((p) => p.memberId === memberId)?.score}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  )
}
