import { nameForYear, type Tier } from '@/config'
import { isBracketTeam, type PlayoffBracket, type BracketGame, type BracketKind, type BracketRound, type BracketSide, type BracketTeam } from '@/selectors'
import type { CardSide } from '../TournamentMatchupCard'
import { TournamentMatchupCard } from '../TournamentMatchupCard'
import { LEAGUE_STYLES } from '../leagues'
import { TeamNameButton } from '../TeamLink'

// One league's playoff or toilet bowl bracket on the home page: a column per week, each with its
// games (the Cup's bracket card: seed, name, score, the winner barred) and, in the first, the two
// teams sitting it out. Columns side by side from `sm`; on a phone they stack into a list, since the
// home page never scrolls sideways. No connector lines: round two is reseeded, so who meets whom
// isn't fixed until round one is over.

const TITLE: Record<BracketKind, { title: string; note: string }> = {
  playoffs: { title: 'Playoffs', note: 'Winners advance' },
  toilet: { title: 'Toilet Bowl', note: 'Losers advance' },
}

/** The teams sitting out round one, under a label that says which kind of bye it is: a good one in
 *  the playoffs, a bad one in the toilet bowl (straight to the semifinals, where losers move on). */
function Byes({ kind, teams, tier, year }: { kind: BracketKind; teams: BracketTeam[]; tier: Tier; year: string }) {
  const good = kind === 'playoffs'
  return (
    <div className="space-y-0.5">
      <p className={`text-[10px] font-bold uppercase tracking-wide ${good ? 'text-positive' : 'text-negative'}`}>{good ? 'Byes' : 'Bad byes'}</p>
      <div className={`space-y-0.5 border border-dashed bg-surface px-1 py-1 ${good ? 'border-positive' : 'border-negative'}`}>
        {teams.map((t) => (
          <div key={t.memberId} className="flex items-center gap-1 border-l-2 border-transparent py-px pl-1 text-xs leading-tight">
            <span className="w-3 shrink-0 text-right text-[10px] tabular-nums text-muted">
              <span className="sr-only">Seed </span>
              {t.seed}
            </span>
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${LEAGUE_STYLES[tier].dot}`} aria-hidden />
            <span className="min-w-0 flex-1 break-words">
              <TeamNameButton ffuId={t.memberId} tight>
                {nameForYear(t.memberId, year) ?? t.memberId}
              </TeamNameButton>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

/** A side as the bracket card takes it; no score before the game's week has begun. */
const cardSide = (side: BracketSide, tier: Tier, scored: boolean): CardSide =>
  isBracketTeam(side) ? { ffuId: side.memberId, tier, seed: side.seed, ...(scored && side.score !== undefined ? { score: side.score } : {}) } : undefined

function GameSlot({ game, tier, year, showLabel, onOpen }: { game: BracketGame; tier: Tier; year: string; showLabel: boolean; onOpen?: ((game: BracketGame) => void) | undefined }) {
  const [a, b] = game.sides
  const scored = game.status !== 'upcoming'
  const names = game.sides.map((s) => (isBracketTeam(s) ? (nameForYear(s.memberId, year) ?? s.memberId) : s.pending))
  return (
    <div className="space-y-0.5">
      {showLabel && <p className="text-[10px] font-bold uppercase tracking-wide text-muted">{game.label}</p>}
      <TournamentMatchupCard
        matchup={{ a: cardSide(a, tier, scored), b: cardSide(b, tier, scored), ...(game.winnerId ? { winner: game.winnerId } : {}) }}
        year={year}
        openText={[isBracketTeam(a) ? undefined : a.pending, isBracketTeam(b) ? undefined : b.pending]}
        onOpen={onOpen && (() => onOpen(game))}
        label={`${game.label}: ${names.join(' v ')}. Open the lineups`}
      />
    </div>
  )
}

/** "Week 15 · Live" while its games are being played, "· Final" once they're over. */
function weekLine(round: BracketRound): string {
  const live = round.games.some((g) => g.status === 'live')
  const final = round.games.every((g) => g.status === 'final')
  return `Week ${round.week}${live ? ' · Live' : final ? ' · Final' : ''}`
}

export function LeagueBracket({ bracket, tier, year, canOpen, onOpen }: {
  bracket: PlayoffBracket
  tier: Tier
  year: string
  /** Whether a game has lineups to show yet (its week has begun). */
  canOpen: (game: BracketGame) => boolean
  onOpen: (game: BracketGame) => void
}) {
  const { title, note } = TITLE[bracket.kind]
  const last = bracket.rounds.length - 1
  return (
    <section aria-label={`${LEAGUE_STYLES[tier].label} ${title}`} className="min-w-0 space-y-2">
      <h4 className="flex items-baseline gap-2 text-xs font-bold uppercase tracking-wider">
        {title}
        <span className="text-[11px] font-semibold normal-case tracking-normal text-muted">{note}</span>
      </h4>
      <div className="grid gap-3 sm:grid-cols-3">
        {bracket.rounds.map((round, i) => (
          <div key={round.week} className="flex min-w-0 flex-col gap-2">
            <header className="border-b-2 border-accent pb-0.5">
              <h5 className="text-[11px] font-bold uppercase tracking-wide text-text">{round.label}</h5>
              <p className="text-[10px] font-semibold uppercase text-muted">{weekLine(round)}</p>
            </header>
            {round.games.map((game) => (
              <GameSlot key={game.key} game={game} tier={tier} year={year} showLabel={game.placement || i === last} onOpen={canOpen(game) ? onOpen : undefined} />
            ))}
            {round.byes.length > 0 && <Byes kind={bracket.kind} teams={round.byes} tier={tier} year={year} />}
          </div>
        ))}
      </div>
    </section>
  )
}
