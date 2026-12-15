import { Link } from 'react-router-dom'
import type { Tier } from '@/config'
import type { Division } from '@/data'
import type { PlayoffBracket, BracketGame, ClinchStatus, SeedRow } from '@/selectors'
import { LEAGUE_STYLES } from '../leagues'
import { TabPanel, Tabs } from '../Tabs'
import { LeagueBracket } from './LeagueBracket'
import { PlayoffSeedTable } from './PlayoffSeedTable'

// The home page once the regular season is over: a league's seeds (the Playoff Machine's own table
// and rules) or its two brackets, the playoffs and the toilet bowl.

export interface PlayoffLeague {
  tier: Tier
  divisions: readonly Division[]
  rows: SeedRow[]
  brackets: { playoffs: PlayoffBracket; toilet: PlayoffBracket }
}

export type PlayoffView = 'seeds' | 'bracket'

const TABS = [
  { id: 'seeds', label: 'Seeds' },
  { id: 'bracket', label: 'Bracket' },
] as const

const HEADING = 'text-sm font-bold uppercase tracking-widest text-muted'

// The seeds are final, and the Bye / Div. winner chips already say what each team has won.
const EMPTY_CLINCHES = new Map<string, ClinchStatus>()

function LeagueHeading({ tier }: { tier: Tier }) {
  const style = LEAGUE_STYLES[tier]
  return <h3 className={`px-3 py-2 text-sm font-bold uppercase tracking-wide ${style.solidHeader}`}>{style.label}</h3>
}

function Seeds({ league: { tier, divisions, rows, brackets }, year }: { league: PlayoffLeague; year: string }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">
        Final regular-season seeds, by the bylaws. Seeds 1–2 have a bye and 3–6 play the quarterfinals; 7–12 go to the
        toilet bowl, where losers advance and 11–12 skip a round. Press H2H or PF to see how a tie was broken.
      </p>
      <LeagueHeading tier={tier} />
      <PlayoffSeedTable
        rows={rows}
        year={year}
        divisions={divisions}
        clinches={EMPTY_CLINCHES}
        caption={`${LEAGUE_STYLES[tier].label} playoff seeds; the line marks the last team in`}
        badByes={new Set(brackets.toilet.rounds[0]?.byes.map((t) => t.memberId))}
      />
      <Link to={`/playoff-machine?tier=${tier}`} className="inline-block text-xs font-semibold text-accent underline-offset-2 hover:underline">
        Seeding rules and every tiebreak in the Playoff Machine →
      </Link>
    </div>
  )
}

function Brackets({ league: { tier, brackets }, year, canOpen, onOpen }: {
  league: PlayoffLeague
  year: string
  canOpen: (game: BracketGame) => boolean
  onOpen: (tier: Tier, game: BracketGame) => void
}) {
  return (
    <div className="space-y-3">
      <LeagueHeading tier={tier} />
      <div className="grid gap-6 lg:grid-cols-2">
        <LeagueBracket bracket={brackets.playoffs} tier={tier} year={year} canOpen={canOpen} onOpen={(g) => onOpen(tier, g)} />
        <LeagueBracket bracket={brackets.toilet} tier={tier} year={year} canOpen={canOpen} onOpen={(g) => onOpen(tier, g)} />
      </div>
    </div>
  )
}

/**
 * One league at a time, picked by a second row of tabs (all three at once was too much for one
 * page). Both choices live in the caller's URL state.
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
      <h2 id="home-playoffs" className={HEADING}>
        {year} Playoffs
      </h2>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs tabs={TABS} value={view} onChange={(id) => onView(id as PlayoffView)} label="Playoff views" />
        <Tabs tabs={leagueTabs} value={league.tier} onChange={(id) => onTier(id as Tier)} label="League" />
      </div>
      <TabPanel id={view}>
        <TabPanel id={league.tier}>
          {view === 'seeds' ? <Seeds league={league} year={year} /> : <Brackets league={league} year={year} canOpen={canOpen} onOpen={onOpen} />}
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
