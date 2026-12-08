import type { Ranked } from '@/selectors'
import { recordLabel } from '../format'
import { TieTable } from './TieTable'
import { TeamTag } from './TeamTag'
import type { WalkContext } from './seedingShared'

// The places decided across divisions (the wild-card race, then the seeds), one line each: the
// team that took the place, the best remaining team of each other division it was compared with,
// and what settled it: a better record, a tie broken (shown in full), or a tie already broken
// above, whose order holds.

function Reason({ place, ctx, earlier }: { place: readonly Ranked[]; ctx: WalkContext; earlier: string }) {
  const [pick, ...others] = place
  if (pick === undefined) return null
  if (others.length === 0) return <p className="text-xs text-muted">The last team left.</p>
  const level = others.filter((r) => pick.tie !== undefined && r.tie?.teams === pick.tie.teams)
  const compared = (
    <>
      Compared with{' '}
      {others.map((r, i) => (
        <span key={r.line.memberId}>
          {i > 0 && (i === others.length - 1 ? ' and ' : ', ')}
          <TeamTag line={r.line} ctx={ctx} />
        </span>
      ))}
    </>
  )
  if (level.length === 0) return <p className="text-xs text-dim">{compared}: best record.</p>
  if (pick.carried) {
    return (
      <p className="text-xs text-dim">
        {compared}: level at {recordLabel(pick.line)}, and they keep the order {earlier} gave them.
      </p>
    )
  }
  return (
    <div className="space-y-1.5">
      <p className="text-xs text-dim">{compared}: level at {recordLabel(pick.line)}, so the tiebreakers decided.</p>
      <TieTable tie={pick.tie!} ctx={ctx} />
    </div>
  )
}

export function MergePlaces({ places, label, ctx, earlier }: {
  places: readonly (readonly Ranked[])[]
  /** The place's name: "Wild card 1", "Seed 3". */
  label: (index: number) => string
  ctx: WalkContext
  /** What a kept tie order came from, for the sentence: "the tie above", "the wild-card race". */
  earlier: string
}) {
  return (
    <ol className="space-y-2.5">
      {places.map((place, i) => (
        <li key={place[0]!.line.memberId} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-2 text-sm">
          <span className="pt-px text-xs font-bold uppercase tracking-wide text-muted">{label(i)}</span>
          <div className="space-y-1">
            <TeamTag line={place[0]!.line} ctx={ctx} strong />
            <Reason place={place} ctx={ctx} earlier={earlier} />
          </div>
        </li>
      ))}
    </ol>
  )
}
