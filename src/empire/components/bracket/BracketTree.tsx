import { Fragment, type ReactNode } from 'react'
import { FaToilet, FaTrophy } from 'react-icons/fa'
import type { BracketMatch, Game, SeasonData } from '@/empire/data'
import { bracketLabel, bracketTree, byeTeams, consolationFormat, nextFirstHolder, playedBrackets, weekStatus } from '@/empire/selectors'
import { TeamRow, TreeMatch } from './TreeMatch'

// One bracket on the home page, laid out as ffu-web lays out its brackets so the two sites read
// alike. From `sm` up it is a grid: a column per round, the two games of a round on rows 2-3 so they
// line up across columns, the final centred between them, and the round's side business (the byes,
// a placement game) on its own row underneath. Lines join the semifinals to the final. On a phone
// the same items stack in round order, since the home page never scrolls sideways.

type Kind = 'playoff' | 'consolation'

// Static class names (Tailwind only sees whole literals): where each item sits from `sm` up. Column
// 3 is the narrow one holding the join into the final.
const GRID = 'sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_1.25rem_minmax(0,1fr)]'
const COL = ['sm:col-start-1', 'sm:col-start-2', 'sm:col-start-4'] as const
const ROW_FOR_GAME = ['sm:row-start-2', 'sm:row-start-3'] as const
const CENTRED = 'sm:row-start-2 sm:row-span-2 sm:self-center'
const UNDERNEATH = 'sm:row-start-4 sm:mt-2'

/** A small label over something in the bracket (a placement game, the byes). */
function Labelled({ label, tone = 'text-muted', className, children }: { label?: string; tone?: string; className: string; children: ReactNode }) {
  return (
    <div className={`min-w-0 space-y-1 ${className}`}>
      {label && <p className={`text-[10px] font-bold uppercase tracking-wide ${tone}`}>{label}</p>}
      {children}
    </div>
  )
}

/**
 * The teams sitting out round one, as ffu-web shows them: green where a bye is earned (the playoffs,
 * and the consolation brackets of 2019-25, whose best teams got them), red in a toilet bowl, where it
 * means a straight path toward last place.
 */
function Byes({ season, kind, ids, className, reigning }: { season: SeasonData; kind: Kind; ids: number[]; className: string; reigning: number | null }) {
  const good = !(kind === 'consolation' && consolationFormat(season) === 'toilet_bowl')
  return (
    <Labelled label="Byes" tone={good ? 'text-positive' : 'text-negative'} className={className}>
      <div className={`divide-y divide-border border border-dashed bg-surface ${good ? 'border-positive' : 'border-negative'}`}>
        {ids.map((id) => (
          <TeamRow key={id} season={season} rosterId={id} fallback="" points={undefined} result={null} leading={false} scoreless ownsFirst={kind === 'consolation' && nextFirstHolder(season, id) === id} reigning={id === reigning} />
        ))}
      </div>
    </Labelled>
  )
}

/** A round's name from its main matches: "Semifinals" over two semifinals, "Championship" over one. */
function roundName(season: SeasonData, kind: Kind, round: number, matches: readonly BracketMatch[]): string {
  const first = matches[0]
  if (!first) return `Round ${round}`
  const label = bracketLabel(season, kind, round, first.place)
  return matches.length > 1 && label.endsWith('final') ? `${label}s` : label
}

const WEEK_STATUS: Record<string, string> = { live: ' · Live', final: ' · Final', upcoming: '' }

function RoundHeader({ season, kind, round, matches, col, current }: { season: SeasonData; kind: Kind; round: number; matches: readonly BracketMatch[]; col: string; current: boolean }) {
  const week = season.playoffWeeks[round - 1]
  return (
    <header className={`border-b-2 border-accent pb-0.5 ${col} sm:row-start-1`}>
      <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-text">
        {roundName(season, kind, round, matches)}
        {current && <span className="bg-accent px-1.5 py-px text-[9px] text-accent-fg">This week</span>}
      </h4>
      <p className="text-[10px] font-semibold uppercase text-muted">
        Week {week ?? '?'}
        {week !== undefined && WEEK_STATUS[weekStatus(season, week)]}
      </p>
    </header>
  )
}

/** The join from the two semifinals (rows 2 and 3) into the final, from `sm` up. */
function Join() {
  return (
    <div aria-hidden className="relative hidden sm:col-start-3 sm:row-span-2 sm:row-start-2 sm:block">
      <div className="absolute bottom-1/4 left-0 top-1/4 w-1/2 border-y-2 border-r-2 border-border" />
      <div className="absolute left-1/2 right-0 top-1/2 border-t-2 border-border" />
    </div>
  )
}

const TITLE = {
  playoff: { title: 'Playoffs', note: 'Winners advance' },
  toilet: { title: 'Toilet Bowl', note: 'Losers advance' },
  consolation: { title: 'Consolation', note: 'Winners advance' },
}

export function BracketTree({ season, kind, onOpen, reigning }: { season: SeasonData; kind: Kind; onOpen: (game: Game) => void; reigning: number | null }) {
  const played = playedBrackets(season)
  const bracket = kind === 'playoff' ? played.winners : played.consolation
  const tree = bracketTree(bracket)
  if (tree.rounds.length === 0) return null
  const toilet = kind === 'consolation' && consolationFormat(season) === 'toilet_bowl'
  const { title, note } = TITLE[kind === 'playoff' ? 'playoff' : toilet ? 'toilet' : 'consolation']
  const currentRound = season.currentWeek === null ? 0 : season.playoffWeeks.indexOf(season.currentWeek) + 1
  const last = tree.rounds.length - 1
  const match = (m: BracketMatch) => <TreeMatch season={season} kind={kind} m={m} onOpen={onOpen} reigning={reigning} />
  return (
    <section aria-label={title} className="min-w-0 space-y-3">
      <h3 className="flex items-baseline gap-2 text-sm font-extrabold uppercase tracking-wider">
        {kind === 'playoff' ? <FaTrophy aria-hidden className="self-center text-notable" /> : toilet ? <FaToilet aria-hidden className="self-center text-muted" /> : null}
        {title}
        <span className="text-xs font-semibold normal-case tracking-normal text-muted">{note}</span>
      </h3>
      <div className={`grid gap-x-4 gap-y-3 ${tree.standardShape ? GRID : 'sm:grid-cols-3'}`}>
        {tree.rounds.map((matches, c) => {
          const round = c + 1
          const col = COL[c] ?? ''
          const placement = tree.placement.filter((m) => m.round === round)
          const byes = round === 1 ? byeTeams(bracket, 1) : []
          return (
            <Fragment key={round}>
              <RoundHeader season={season} kind={kind} round={round} matches={matches} col={col} current={round === currentRound} />
              {matches.map((m, i) => (
                <div key={m.match} className={`min-w-0 ${col} ${c === last ? CENTRED : (ROW_FOR_GAME[i] ?? '')}`}>
                  {match(m)}
                </div>
              ))}
              {byes.length > 0 && <Byes season={season} kind={kind} ids={byes} className={`${col} ${UNDERNEATH}`} reigning={reigning} />}
              {placement.map((m) => (
                <Labelled key={m.match} className={`${col} ${UNDERNEATH}`}>
                  {match(m)}
                </Labelled>
              ))}
            </Fragment>
          )
        })}
        {tree.standardShape && <Join />}
      </div>
    </section>
  )
}
