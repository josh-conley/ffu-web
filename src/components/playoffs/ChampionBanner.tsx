import { FaTrophy } from 'react-icons/fa'
import { nameForYear, type Tier } from '@/config'
import type { PlayoffBracket } from '@/selectors'
import { TeamLink } from '../TeamLink'
import { LEAGUE_STYLES } from '../leagues'

/** The league's champion, once the final is played: the bracket's headline, in its league's color. */
export function ChampionBanner({ tier, year, bracket }: { tier: Tier; year: string; bracket: PlayoffBracket }) {
  const final = bracket.rounds.at(-1)?.games.find((g) => !g.placement)
  if (final?.status !== 'final' || final.winnerId === undefined) return null
  const style = LEAGUE_STYLES[tier]
  return (
    <div className={`flex items-center gap-4 border-2 px-4 py-3 ${style.border} ${style.badge}`}>
      <FaTrophy aria-hidden className={`size-8 shrink-0 ${style.text}`} />
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-widest">
          {year} {style.label} Champion
        </p>
        <TeamLink ffuId={final.winnerId} logoSize={28} className="gap-2">
          <span className="truncate text-xl font-extrabold">{nameForYear(final.winnerId, year) ?? final.winnerId}</span>
        </TeamLink>
      </div>
    </div>
  )
}
