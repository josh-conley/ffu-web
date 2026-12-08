import type { Tie, TiebreakStep } from '@/selectors'
import { formatPoints, ordinal, recordLabel } from '../format'
import { STEP_LABEL, teamName, type WalkContext } from './seedingShared'

// One broken tie, in full: every team level on the record, in the order the tiebreak put them,
// with each team's record against the others, its points, its draft slot when the draft decided
// anything, and what placed it. The sentence under it says how the steps were applied.

const STEP_WORDS: Record<TiebreakStep, string> = {
  h2h: 'head to head',
  points: 'points for',
  draft: 'the later first-round draft pick',
}

/** "Head to head, then points for between those still level": the steps this tie used, in order. */
function howDecided(tie: Tie): string {
  // The draft only decides between teams level on points too, so points for was always applied first.
  const applied = (s: TiebreakStep) => tie.teams.some((t) => t.step === s || (s === 'points' && t.step === 'draft'))
  const used = (['h2h', 'points', 'draft'] as const).filter(applied)
  if (used.length === 1 && used[0] === 'h2h') return 'Head to head, as a record against the other tied teams, separated them.'
  const rest = used.filter((s) => s !== 'h2h').map((s) => STEP_WORDS[s]).join(', then ')
  return used.includes('h2h') ? `Head to head first, then ${rest} between those still level on it.` : `Level on head to head, so ${rest} decided.`
}

const TH = 'py-1 font-semibold'

export function TieTable({ tie, ctx }: { tie: Tie; ctx: WalkContext }) {
  const draft = tie.teams.some((t) => t.step === 'draft')
  return (
    <div className="space-y-1">
      <table className="w-full max-w-md text-xs">
        <thead>
          <tr className="border-b border-border text-muted">
            <th scope="col" className={`${TH} text-left`}>Level at {recordLabel(tie.record)}</th>
            <th scope="col" className={`${TH} text-right`} title="Record in games against the other tied teams">H2H</th>
            <th scope="col" className={`${TH} text-right`} title="Points for">PF</th>
            {draft && <th scope="col" className={`${TH} text-right`} title="First-round draft slot">Pick</th>}
            <th scope="col" className={`${TH} pl-3 text-left`} title="What placed this team in the tie">By</th>
          </tr>
        </thead>
        <tbody>
          {tie.teams.map((t) => (
            <tr key={t.memberId} className={`border-b border-border/50 ${t.memberId === ctx.focusId ? 'bg-pick font-bold' : ''}`}>
              <td className="max-w-40 truncate py-1 pr-2">{teamName(t.memberId, ctx.year)}</td>
              <td className="py-1 text-right tabular-nums">{recordLabel(t.headToHead)}</td>
              <td className="py-1 pl-2 text-right tabular-nums">{formatPoints(t.pointsFor)}</td>
              {draft && <td className="py-1 pl-2 text-right tabular-nums">{t.draftSlot === undefined ? '—' : ordinal(t.draftSlot)}</td>}
              <td className="py-1 pl-3 font-semibold">{STEP_LABEL[t.step]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-dim">{howDecided(tie)}</p>
    </div>
  )
}
