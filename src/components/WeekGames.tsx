import { useState } from 'react'
import type { Game, SeasonData } from '@/data'
import { formatPoints } from '@/lib/format'
import { gamesInWeek, isPlayoffWeek, medianResults, seeds, teamLabel, weekStatus, weeklyMedians } from '@/selectors'
import { BoxScoreDialog } from './BoxScoreDialog'
import { MatchupCard } from './MatchupCard'

/** The week's median, for a regular-season week with the median game. */
function MedianNote({ season, week }: { season: SeasonData; week: number }) {
  if (!season.medianGame || isPlayoffWeek(season, week) || weekStatus(season, week) !== 'final') return null
  const median = weeklyMedians(season).get(week)
  if (median === undefined) return null
  return (
    <p className="text-sm text-muted">
      League median <span className="font-mono font-semibold text-text">{formatPoints(median)}</span>: every team above it also banks a win this week (MED W), every team below it a loss (MED L).
    </p>
  )
}

/** Playoff weeks: who isn't playing (a bye, or already out of both brackets). */
function SittingOut({ season, games }: { season: SeasonData; games: Game[] }) {
  const playing = new Set(games.flatMap((g) => g.sides.map((s) => s.rosterId)))
  const out = season.teams.filter((t) => !playing.has(t.rosterId))
  if (out.length === 0) return null
  return <p className="text-sm text-muted">Not playing: {out.map((t) => teamLabel(season.year, t)).join(', ')}</p>
}

/** Every game of one week as cards, each opening its box score. */
export function WeekGames({ season, week }: { season: SeasonData; week: number }) {
  const [open, setOpen] = useState<Game | null>(null)
  const games = gamesInWeek(season, week)
  const status = weekStatus(season, week)
  const median = medianResults(season, week)
  const seedOf = seeds(season)
  const order = { playoff: 0, regular: 0, consolation: 1 }
  const sorted = [...games].sort((a, b) => order[a.kind] - order[b.kind])
  if (games.length === 0) return <p className="text-muted">No games this week.</p>
  return (
    <div className="space-y-4">
      <MedianNote season={season} week={week} />
      <ul className="grid gap-3 sm:grid-cols-2">
        {sorted.map((g) => (
          // min-w-0: a grid item won't shrink below its content's width otherwise, and a long team
          // name plus username then pushes the card past a phone's screen instead of truncating.
          <li key={`${g.sides[0].rosterId}-${g.sides[1].rosterId}`} className="min-w-0">
            <MatchupCard season={season} game={g} status={status} onOpen={() => setOpen(g)} median={median} seeds={seedOf} />
          </li>
        ))}
      </ul>
      {isPlayoffWeek(season, week) && <SittingOut season={season} games={games} />}
      {open && <BoxScoreDialog season={season} game={open} onClose={() => setOpen(null)} />}
    </div>
  )
}
