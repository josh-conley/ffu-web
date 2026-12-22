import { useMemo } from 'react'
import type { Game, SeasonData } from '@/empire/data'
import { useLineups, usePlayers } from '@/empire/hooks/useData'
import { useLiveTick } from '@/empire/hooks/useLiveTick'
import { gameLabel, lineupFor, lineupPlayerIds, rosterName, teamOf, weekLabel, weekStatus } from '@/empire/selectors'
import { BoxScore, type BoxSide } from './BoxScore'
import { Dialog } from './Dialog'
import { ErrorMessage } from './ErrorMessage'
import { LoadingSpinner } from './LoadingSpinner'

function useSides(season: SeasonData, game: Game) {
  const live = weekStatus(season, game.week) === 'live'
  const tick = useLiveTick(live)
  const lineups = useLineups(season.year, true, live ? String(tick) : '')
  const sides = useMemo((): readonly [BoxSide, BoxSide] | null => {
    if (!lineups.data) return null
    const [a, b] = game.sides.map((s) => ({ team: teamOf(season, s.rosterId), points: s.points, lineup: lineupFor(lineups.data!, game.week, s.rosterId) }))
    return a?.lineup && b?.lineup ? [a as BoxSide, b as BoxSide] : null
  }, [lineups.data, season, game])
  return { sides, error: lineups.error, loading: lineups.data === undefined }
}

/** A game's box score in the site's dialog. Loads the season's lineups (and any newer players' names) on open. */
export function BoxScoreDialog({ season, game, onClose }: { season: SeasonData; game: Game; onClose: () => void }) {
  const { sides, error, loading } = useSides(season, game)
  const players = usePlayers(sides ? lineupPlayerIds(sides.map((s) => s.lineup)) : [])
  const names = game.sides.map((s) => rosterName(season, s.rosterId)).join(' vs ')
  const subtitle = [weekLabel(season, game.week), gameLabel(season, game)].filter(Boolean).join(' · ')
  return (
    <Dialog label={`Box score: ${names}`} title={`${season.year} · ${subtitle}`} width="lg" onClose={onClose}>
      {error ? (
        <div className="p-4">
          <ErrorMessage error={error} />
        </div>
      ) : loading || !players.data ? (
        <div className="p-8">
          <LoadingSpinner />
        </div>
      ) : sides ? (
        <BoxScore season={season} sides={sides} players={players.data} />
      ) : (
        <p className="p-6 text-sm text-muted">Lineups aren&apos;t available for this game.</p>
      )}
    </Dialog>
  )
}
