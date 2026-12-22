import { Link } from 'react-router-dom'
import type { Tier } from '@/config'
import type { Division } from '@/data'
import type { PlayoffBracket, BracketGame, ClinchStatus, SeedRow } from '@/selectors'
import { leagueSegButton } from '../controls'
import { LEAGUE_STYLES } from '../leagues'
import { TabPanel, Tabs } from '../Tabs'
import { ChampionBanner } from './ChampionBanner'
import { LeagueBracket } from './LeagueBracket'
import { PlayoffSeedTable } from './PlayoffSeedTable'

// The home page once the regular season is over: a league's seeds (the Playoff Machine's own table
// and rules) or its two brackets, the playoffs and the toilet bowl.

export interface PlayoffLeague {
  tier: Tier
  divisions: readonly Division[]
  rows: SeedRow[]
  brackets: { playoffs: PlayoffBracket; toilet: PlayoffBracket }
  /** Each team's UPR through the regular season (it doesn't move in the playoffs). */
  upr: ReadonlyMap<string, number>
}

export type PlayoffView = 'standings' | 'bracket'

const TABS = [
  // The bracket's id stays 'bracket' (`?playoffs=bracket`) so links shared before the rename still work.
  { id: 'bracket', label: 'Playoffs' },
  { id: 'standings', label: 'Standings' },
] as const

const HEADING = 'text-sm font-bold uppercase tracking-widest text-muted'

// The seeds are final, and the Bye / Div. winner chips already say what each team has won.
const EMPTY_CLINCHES = new Map<string, ClinchStatus>()

function Seeds({ league: { tier, divisions, rows, brackets }, year }: { league: PlayoffLeague; year: string }) {
  return (
    <div className="space-y-3">
      <PlayoffSeedTable
        rows={rows}
        year={year}
        divisions={divisions}
        clinches={EMPTY_CLINCHES}
        caption={`${LEAGUE_STYLES[tier].label} playoff seeds; the line marks the last team in`}
        badByes={new Set(brackets.toilet.rounds[0]?.byes.map((t) => t.memberId))}
        scroll={false}
      />
      <Link to={`/playoff-machine?tier=${tier}`} className="inline-block text-xs font-semibold text-accent underline-offset-2 hover:underline">
        Seeding rules and every tiebreak in the Playoff Machine →
      </Link>
    </div>
  )
}

function Brackets({ league: { tier, brackets, upr, rows }, year, canOpen, onOpen }: {
  league: PlayoffLeague
  year: string
  canOpen: (game: BracketGame) => boolean
  onOpen: (tier: Tier, game: BracketGame) => void
}) {
  const facts = { upr, records: new Map(rows.map((r) => [r.memberId, r])) }
  return (
    <div className="space-y-10">
      <ChampionBanner tier={tier} year={year} bracket={brackets.playoffs} />
      <LeagueBracket bracket={brackets.playoffs} tier={tier} year={year} facts={facts} canOpen={canOpen} onOpen={(g) => onOpen(tier, g)} />
      <LeagueBracket bracket={brackets.toilet} tier={tier} year={year} facts={facts} canOpen={canOpen} onOpen={(g) => onOpen(tier, g)} />
    </div>
  )
}

/**
 * One league at a time, picked by a second row of tabs in each league's color, which stand in for
 * a league banner (all three at once was too much for one page). Both choices live in the URL.
 */
export function HomePlayoffs({ year, leagues, view, onView, tier, onTier, canOpen, onOpen }: {
  year: string
  leagues: readonly PlayoffLeague[]
  view: PlayoffView
  onView: (view: PlayoffView) => void
  tier: Tier
  onTier: (tier: Tier) => void
  /** Whether a bracket game has lineups to show yet. */
  canOpen: (game: BracketGame) => boolean
  onOpen: (tier: Tier, game: BracketGame) => void
}) {
  const league = leagues.find((l) => l.tier === tier) ?? leagues[0]
  if (!league) return null
  const leagueTabs = leagues.map((l) => ({ id: l.tier, label: LEAGUE_STYLES[l.tier].label }))
  return (
    <section className="space-y-3" aria-labelledby="home-playoffs">
      <h2 id="home-playoffs" className={`border-l-4 pl-3 text-2xl font-extrabold uppercase tracking-tight sm:text-3xl ${LEAGUE_STYLES[league.tier].border}`}>
        {year} Playoffs
      </h2>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs tabs={TABS} value={view} onChange={(id) => onView(id as PlayoffView)} label="Playoff views" />
        <Tabs tabs={leagueTabs} value={league.tier} onChange={(id) => onTier(id as Tier)} label="League" buttonClass={(id, selected) => leagueSegButton(id as Tier, selected)} />
      </div>
      <TabPanel id={view}>
        <TabPanel id={league.tier}>
          {view === 'standings' ? <Seeds league={league} year={year} /> : <Brackets league={league} year={year} canOpen={canOpen} onOpen={onOpen} />}
        </TabPanel>
      </TabPanel>
    </section>
  )
}

/** Holds the section's place while the seeds load, so the page below doesn't jump when they land. */
export function HomePlayoffsPlaceholder() {
  return (
    <section className="space-y-3" role="status" aria-label="Loading the playoffs">
      <h2 className={HEADING}>Playoffs</h2>
      <div aria-hidden className="h-[40rem] animate-pulse border border-border bg-surface-2/40" />
    </section>
  )
}
