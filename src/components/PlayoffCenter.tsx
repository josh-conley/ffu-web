import { useState } from 'react'
import { FaToilet, FaTrophy } from 'react-icons/fa'
import type { Game, SeasonData } from '@/data'
import { championOf, consolationFormat, rosterName, sleeperName, teamOf, weekLabel, weekStatus } from '@/selectors'
import { BoxScoreDialog } from './BoxScoreDialog'
import { BracketTree } from './bracket/BracketTree'

const STATUS: Record<string, string> = { live: 'being played now', final: 'final', upcoming: 'coming up' }

/** The champion, once crowned: the season's headline. */
function ChampionBanner({ season }: { season: SeasonData }) {
  const champion = championOf(season)
  if (champion === null) return null
  const managerId = teamOf(season, champion).managerId
  return (
    <div className="flex items-center gap-4 border-2 border-notable bg-notable-bg px-4 py-3">
      <FaTrophy aria-hidden className="size-8 shrink-0 text-notable" />
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-notable">{season.year} Champion</p>
        <p className="text-xl font-extrabold">
          {rosterName(season, champion)}
          {managerId && <span className="ml-2 text-sm font-semibold text-muted">{sleeperName(managerId)}</span>}
        </p>
      </div>
    </div>
  )
}

/**
 * The home page in a playoff week: the brackets, in full, instead of a list of the week's games
 * (each bracket game opens its box score). The championship bracket leads; the losers bracket
 * (a toilet bowl from 2026) follows.
 */
export function PlayoffCenter({ season, week }: { season: SeasonData; week: number }) {
  const [open, setOpen] = useState<Game | null>(null)
  const toilet = consolationFormat(season) === 'toilet_bowl'
  const round = season.playoffWeeks.indexOf(week) + 1
  return (
    <section aria-labelledby="playoffs-title" className="space-y-6">
      <header className="border-l-4 border-accent pl-3">
        <h2 id="playoffs-title" className="text-2xl font-extrabold uppercase tracking-tight sm:text-3xl">
          {season.year} Playoffs
        </h2>
        <p className="text-sm text-muted">
          {weekLabel(season, week)} of {season.playoffWeeks.length}, {STATUS[weekStatus(season, week)]}
          {round === season.playoffWeeks.length ? ' · Championship week' : ''}
        </p>
      </header>
      <ChampionBanner season={season} />
      <BracketTree season={season} kind="playoff" title="Championship bracket" icon={<FaTrophy aria-hidden className="text-notable" />} onOpen={setOpen} />
      <BracketTree
        season={season}
        kind="consolation"
        title={toilet ? 'Toilet Bowl · losers advance' : 'Consolation bracket'}
        icon={toilet ? <FaToilet aria-hidden className="text-muted" /> : undefined}
        onOpen={setOpen}
      />
      {open && <BoxScoreDialog season={season} game={open} onClose={() => setOpen(null)} />}
    </section>
  )
}
