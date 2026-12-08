import { nameForYear } from '@/config'
import type { LevelGroup, SeedRow } from '@/selectors'
import { formatPoints, recordLabel } from '../format'
import { countWord, stepHow, stepTitle } from './tieStory'

// The tiebreak popover: the whole tie a team was in, not just its last pair. Everyone level with it
// on record, in seed order with their record against each other, then every step that ordered
// them, in order. Under the bylaws a tie can be settled in several steps (a division first, then
// one place at a time across divisions), so the steps are the explanation.

type Name = (id: string) => string
type DivisionName = (divisionId: number | undefined) => string | undefined

function LevelTable({ group, memberId, name, division }: { group: LevelGroup; memberId: string; name: Name; division: DivisionName }) {
  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="border-b border-border text-muted">
          <th scope="col" className="py-1 pr-1 text-right font-semibold" title="Seed">#</th>
          <th scope="col" className="py-1 text-left font-semibold">Team</th>
          <th scope="col" className="py-1 pl-2 text-left font-semibold">Div</th>
          <th scope="col" className="py-1 pl-2 text-right font-semibold" title={`Record against the other ${recordLabel(group.record)} teams`}>
            vs {recordLabel(group.record)}
          </th>
          <th scope="col" className="py-1 pl-2 text-right font-semibold" title="Points for">PF</th>
        </tr>
      </thead>
      <tbody>
        {group.teams.map((t) => (
          <tr key={t.memberId} className={t.memberId === memberId ? 'bg-pick font-bold' : ''}>
            <td className="py-1 pr-1 text-right tabular-nums">{t.seed}</td>
            <td className="max-w-36 truncate py-1">{name(t.memberId)}</td>
            <td className="whitespace-nowrap py-1 pl-2">
              {division(t.divisionId) ?? '—'}
              {t.divisionWinner && <span className="font-normal text-muted" title="Division winner"> (won)</span>}
            </td>
            <td className="py-1 pl-2 text-right tabular-nums">{recordLabel(t.headToHead)}</td>
            <td className="py-1 pl-2 text-right tabular-nums">{formatPoints(t.pointsFor)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function TiebreakDetail({ row, year, divisionName }: { row: SeedRow; year: string; divisionName: DivisionName }) {
  const group = row.level
  if (group === undefined) return null
  const name: Name = (id) => nameForYear(id, year) ?? id
  const division = (id: number) => divisionName(id) ?? 'the division'
  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <p className="text-xs font-bold uppercase tracking-wider text-muted">Why seed {row.seed}?</p>
        <p className="text-xs text-dim">
          {countWord(group.teams.length)} teams finished {recordLabel(group.record)}. Ties are settled within each division first,
          then across divisions one place at a time, comparing the best remaining team of each division. A team never passes a
          division rival sorted above it.
        </p>
      </div>
      <LevelTable group={group} memberId={row.memberId} name={name} division={divisionName} />
      {group.steps.length > 0 && (
        <ol className="space-y-2 text-xs">
          {group.steps.map((step, i) => (
            <li key={i} className="grid grid-cols-[1.25rem_minmax(0,1fr)]">
              <span className="font-bold tabular-nums text-muted">{i + 1}.</span>
              <span>
                <span className="font-bold text-text">{stepTitle(step, name, division)}.</span>{' '}
                <span className="text-dim">{stepHow(step, group.steps, name)}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
