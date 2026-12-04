import { Link } from 'react-router-dom'
import { FaArrowRightLong, FaTrophy } from 'react-icons/fa6'
import { CUP_ACCENT, CUP_NAME, CUP_YEAR, nameForYear } from '@/config'
import type { CupFinalResult, ResolvedSide } from '@/selectors'
import { formatPoints, seedLabel } from './format'
import { LEAGUE_STYLES } from './leagues'
import { TeamLogo } from './TeamLogo'

/**
 * The home page's door to the FFU Cup, at the top of the page, in the Cup's own accent rather than
 * the site red so it reads as a doorway to that competition (the page it lands on is themed the
 * same way). The whole banner is the link.
 *
 * Until the final is decided it is one line: it sits above the live matchups, which are what people
 * come for on a game day, so it costs them a row rather than a screen. Once there is a champion it
 * grows into a card that crowns them, since that is news worth the extra two lines for the rest of
 * the season.
 */
export function CupBanner({ result }: { result?: CupFinalResult }) {
  return (
    <Link
      to="/cup"
      className={`group flex items-center gap-3 border px-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${result ? 'py-3' : 'py-2.5'}`}
      style={{ borderColor: result ? CUP_ACCENT : `${CUP_ACCENT}66`, backgroundColor: `${CUP_ACCENT}1a` }}
    >
      <FaTrophy className={`shrink-0 ${result ? 'text-2xl' : 'text-lg'}`} aria-hidden style={{ color: CUP_ACCENT }} />
      {result ? (
        <ChampionLines result={result} />
      ) : (
        <span className="min-w-0 font-extrabold uppercase tracking-tight">
          {CUP_YEAR} {CUP_NAME} <span className="font-semibold normal-case text-muted">· See the bracket</span>
        </span>
      )}
      <FaArrowRightLong className="ml-auto shrink-0 text-muted transition-transform group-hover:translate-x-1" aria-hidden />
    </Link>
  )
}

const teamName = (ffuId: string) => nameForYear(ffuId, CUP_YEAR) ?? ffuId

/** "Premier #8": the league a side came from and its draw seed. */
const sideTag = (side: ResolvedSide) => [LEAGUE_STYLES[side.tier].label, seedLabel(side.seed)].filter(Boolean).join(' ')

function ChampionLines({ result }: { result: CupFinalResult }) {
  const { champion, runnerUp } = result
  const score = champion.score !== undefined && runnerUp.score !== undefined
    ? ` ${formatPoints(champion.score)}–${formatPoints(runnerUp.score)}`
    : ''
  return (
    <>
      <TeamLogo ffuId={champion.ffuId} size={48} clickable={false} />
      <div className="min-w-0">
        <div className="text-[10px] font-bold uppercase tracking-widest" style={{ color: CUP_ACCENT }}>
          {CUP_YEAR} {CUP_NAME} Champion
        </div>
        <div className="truncate text-xl font-extrabold uppercase tracking-tight">{teamName(champion.ffuId)}</div>
        <div className="text-sm text-muted">
          {sideTag(champion)} · Beat {teamName(runnerUp.ffuId)} ({sideTag(runnerUp)}){score} in the final
        </div>
      </div>
    </>
  )
}
