import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Tier } from '@/config'
import type { Division } from '@/data'
import type { PlayoffBracket, BracketGame, ClinchStatus, SeedRow } from '@/selectors'
import { LEAGUE_STYLES } from '../leagues'
import { LeagueJumpLinks } from '../LeagueJumpLinks'
import { TabPanel, Tabs } from '../Tabs'
import { LeagueBracket } from './LeagueBracket'
import { PlayoffSeedTable } from './PlayoffSeedTable'

// The home page once the regular season is over: each league's seeds (the Playoff Machine's own
// table and rules) and its two brackets, the playoffs and the toilet bowl. The leagues stack at every
// width, the seed table being too wide for a third of the page, so the jump links stay up too.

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

const anchor = (tier: Tier) => `playoffs-${tier.toLowerCase()}`

// The seeds are final, and the Bye / Div. winner chips already say what each team has won.
const EMPTY_CLINCHES = new Map<string, ClinchStatus>()

function LeagueBlock({ tier, children }: { tier: Tier; children: ReactNode }) {
  const style = LEAGUE_STYLES[tier]
  return (
    // scroll-mt clears the sticky header, which would otherwise cover the league's heading.
    <section id={anchor(tier)} aria-label={style.label} className="min-w-0 scroll-mt-24 space-y-3">
      <h3 className={`px-3 py-2 text-sm font-bold uppercase tracking-wide ${style.solidHeader}`}>{style.label}</h3>
      {children}
    </section>
  )
}

function SeedsPanel({ leagues, year }: { leagues: readonly PlayoffLeague[]; year: string }) {
  return (
    <div className="space-y-6">
      <p className="text-sm text-muted">
        Final regular-season seeds, by the bylaws. Seeds 1–2 have a bye and 3–6 play the quarterfinals; 7–12 go to the
        toilet bowl, where losers advance and 11–12 skip a round. Press H2H or PF to see how a tie was broken.
      </p>
      {leagues.map(({ tier, divisions, rows, brackets }) => (
        <LeagueBlock key={tier} tier={tier}>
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
        </LeagueBlock>
      ))}
    </div>
  )
}

function BracketPanel({ leagues, year, canOpen, onOpen }: {
  leagues: readonly PlayoffLeague[]
  year: string
  canOpen: (game: BracketGame) => boolean
  onOpen: (tier: Tier, game: BracketGame) => void
}) {
  return (
    <div className="space-y-8">
      {leagues.map(({ tier, brackets }) => (
        <LeagueBlock key={tier} tier={tier}>
          <div className="grid gap-6 lg:grid-cols-2">
            <LeagueBracket bracket={brackets.playoffs} tier={tier} year={year} canOpen={canOpen} onOpen={(g) => onOpen(tier, g)} />
            <LeagueBracket bracket={brackets.toilet} tier={tier} year={year} canOpen={canOpen} onOpen={(g) => onOpen(tier, g)} />
          </div>
        </LeagueBlock>
      ))}
    </div>
  )
}

export function HomePlayoffs({ year, leagues, view, onView, canOpen, onOpen }: {
  year: string
  leagues: readonly PlayoffLeague[]
  view: PlayoffView
  onView: (view: PlayoffView) => void
  /** Whether a bracket game has lineups to show yet. */
  canOpen: (game: BracketGame) => boolean
  onOpen: (tier: Tier, game: BracketGame) => void
}) {
  return (
    <section className="space-y-3" aria-labelledby="home-playoffs">
      <h2 id="home-playoffs" className={HEADING}>
        {year} Playoffs
      </h2>
      <Tabs tabs={TABS} value={view} onChange={(id) => onView(id as PlayoffView)} label="Playoff views" />
      <LeagueJumpLinks tiers={leagues.map((l) => l.tier)} anchor={anchor} wideToo />
      <TabPanel id={view}>
        {view === 'seeds' ? <SeedsPanel leagues={leagues} year={year} /> : <BracketPanel leagues={leagues} year={year} canOpen={canOpen} onOpen={onOpen} />}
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
