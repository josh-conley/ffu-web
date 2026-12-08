import { nameForYear } from '@/config'
import { levelOnHeadToHead, type SeedRow, type SeedTie } from '@/selectors'
import { formatPoints, ordinal, recordLabel } from '../format'

// The tiebreak popover: why a team holds its seed, verdict first. The tie that set its place last
// (its seed, else the wild cards, the byes or its division) gets a plain sentence and its table;
// any earlier tie the team was in gets one line under it.

type Name = (id: string) => string

/** "A", "A and B", "A, B and C". */
const list = (names: readonly string[]) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)

const othersIn = (tie: SeedTie, memberId: string, name: Name) => tie.teams.filter((t) => t.memberId !== memberId).map((t) => name(t.memberId))

/** What the tie was for, finishing "Level at 7-6 with X …". */
function forWhat(tie: SeedTie, division: string): string {
  if (tie.context === 'division') return `for the ${division} title`
  if (tie.context === 'divisionRivals') return `behind the ${division} winner`
  if (tie.context === 'divisionWinners') return 'among the division winners, for the byes'
  if (tie.context === 'wildCard') return 'for the wild cards'
  return 'in the seeding'
}

/** The sentence on what decided the team's place in its main tie. */
function verdict(tie: SeedTie, memberId: string, name: Name): string {
  const own = tie.teams.find((t) => t.memberId === memberId)!
  const others = othersIn(tie, memberId, name)
  if (tie.step === 'h2h') return `Head to head decided it: ${name(memberId)} went ${recordLabel(own.headToHead)} against ${others.length === 1 ? others[0] : 'them'}.`
  if (tie.step === 'draft') {
    const pick = own.draftSlot === undefined ? '' : ` (${name(memberId)} picked ${ordinal(own.draftSlot)})`
    return `Level on head to head and points for, so the later first-round pick decided it${pick}.`
  }
  const level = levelOnHeadToHead(tie, memberId)
  if (level.length === others.length) return 'Head to head was level, so points for decided it.'
  return `Level on head to head with ${list(level.map(name))}, so points for decided it.`
}

/** One line for an earlier tie: where the team stood, who it was level with, and what decided it. */
function earlierLine(tie: SeedTie, row: SeedRow, division: string, name: Name): string {
  const own = tie.teams.find((t) => t.memberId === row.memberId)!
  const how = tie.step === 'h2h' ? `head to head decided it (${recordLabel(own.headToHead)})` : tie.step === 'points' ? 'points for decided it' : 'the draft decided it'
  const standing =
    tie.context === 'division' || tie.context === 'divisionRivals'
      ? row.divisionRank === 1 ? `Won ${division}` : `${ordinal(row.divisionRank)} in ${division}`
      : tie.context === 'divisionWinners' ? 'Among the division winners' : 'In the wild-card race'
  return `${standing}, level at ${recordLabel(tie.record)} with ${list(othersIn(tie, row.memberId, name))}; ${how}.`
}

function TieTable({ tie, memberId, name }: { tie: SeedTie; memberId: string; name: Name }) {
  const draft = tie.step === 'draft'
  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="border-b border-border text-muted">
          <th scope="col" className="py-1 text-left font-semibold">Team</th>
          <th scope="col" className="py-1 text-right font-semibold" title="Record in games against the other tied teams">H2H</th>
          <th scope="col" className="py-1 text-right font-semibold" title="Points for">PF</th>
          {draft && <th scope="col" className="py-1 text-right font-semibold" title="First-round draft slot">Pick</th>}
        </tr>
      </thead>
      <tbody>
        {tie.teams.map((t) => (
          <tr key={t.memberId} className={t.memberId === memberId ? 'bg-pick font-bold' : ''}>
            <td className="max-w-40 truncate py-1 pr-2">{name(t.memberId)}</td>
            <td className="py-1 text-right tabular-nums">{recordLabel(t.headToHead)}</td>
            <td className="py-1 pl-2 text-right tabular-nums">{formatPoints(t.pointsFor)}</td>
            {draft && <td className="py-1 pl-2 text-right tabular-nums">{t.draftSlot === undefined ? '—' : ordinal(t.draftSlot)}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function TiebreakDetail({ row, year, divisionName }: { row: SeedRow; year: string; divisionName?: string }) {
  const main = row.tiebreaks.at(-1)
  if (main === undefined) return null
  const name: Name = (id) => nameForYear(id, year) ?? id
  const division = divisionName ?? 'the division'
  const earlier = row.tiebreaks.slice(0, -1)
  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <p className="text-xs font-bold uppercase tracking-wider text-muted">Why seed {row.seed}?</p>
        <p className="text-sm">
          Level at {recordLabel(main.record)} with {list(othersIn(main, row.memberId, name))} {forWhat(main, division)}.{' '}
          {verdict(main, row.memberId, name)}
        </p>
      </div>
      <TieTable tie={main} memberId={row.memberId} name={name} />
      {earlier.map((tie) => (
        <p key={tie.context} className="text-xs text-dim">
          <span className="font-semibold text-text">Earlier:</span> {earlierLine(tie, row, division, name)}
        </p>
      ))}
    </div>
  )
}
