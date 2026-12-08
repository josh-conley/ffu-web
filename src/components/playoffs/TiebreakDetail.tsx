import type { ReactNode } from 'react'
import { nameForYear } from '@/config'
import type { DivisionTie, SeedRow, SeedTie, SeedTieTeam, TieTeam } from '@/selectors'
import { formatPoints, ordinal, recordLabel } from '../format'
import { STEP_LABEL } from './tiebreakLabels'
import { circularLines, divisionIntro, levelLines, sharedIntro, tieIntro } from './tieStory'

// The tiebreak popover, in the order the bylaws apply them. First each division's own tiebreak
// between division mates level on record (head to head among them only), which sets the division
// order. Then the tie its seed came from (the wild cards and seeds, or the byes): everyone level with
// it on record, in seed order, with their record against the rest of the group, points for, and
// what placed each (head to head, points for, the draft, or a division winner kept on top). A tie
// whose comparison contradicted a division's order says so, and that it went to points for. When a division's tie
// is exactly the seeding tie's teams, the two are the same breakdown, so it shows once.

type Name = (id: string) => string
type DivisionName = (divisionId: number | undefined) => string | undefined

const TH = 'py-1 pl-2 text-right font-semibold'
const TD = 'py-1 pl-2 text-right tabular-nums'

/** A tied team: a division tie's teams have no seed, division or move. */
type Row = TieTeam & Partial<Pick<SeedTieTeam, 'seed' | 'divisionId' | 'divisionWinner' | 'lifted'>>

function TieTable({ teams, memberId, name, division, h2hTitle }: {
  teams: readonly Row[]
  memberId: string
  name: Name
  /** Shows the seed and division columns (the main tie); absent for a division's own tie. */
  division?: DivisionName
  h2hTitle: string
}) {
  const draft = teams.some((t) => t.step === 'draft')
  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="border-b border-border text-muted">
          {division && <th scope="col" className="py-1 pr-1 text-right font-semibold" title="Seed">#</th>}
          <th scope="col" className="py-1 text-left font-semibold">Team</th>
          {division && <th scope="col" className="py-1 pl-2 text-left font-semibold">Div</th>}
          <th scope="col" className={TH} title={h2hTitle}>H2H</th>
          <th scope="col" className={TH} title="Points for">PF</th>
          {draft && <th scope="col" className={TH} title="First-round draft slot">Pick</th>}
          <th scope="col" className={`${TH} text-left`} title="What placed it: head to head, points for, the draft, or (Div) kept above its division mates as their division's winner">By</th>
        </tr>
      </thead>
      <tbody>
        {teams.map((t) => (
          <tr key={t.memberId} className={t.memberId === memberId ? 'bg-pick font-bold' : ''}>
            {division && <td className="py-1 pr-1 text-right tabular-nums">{t.seed}</td>}
            <td className="max-w-36 truncate py-1">{name(t.memberId)}</td>
            {division && (
              <td className="whitespace-nowrap py-1 pl-2">
                {division(t.divisionId) ?? '—'}
                {t.divisionWinner && <span className="font-normal text-muted" title="Division winner"> (won)</span>}
              </td>
            )}
            <td className={TD}>{recordLabel(t.headToHead)}</td>
            <td className={TD}>{formatPoints(t.pointsFor)}</td>
            {draft && <td className={TD}>{t.draftSlot === undefined ? '—' : ordinal(t.draftSlot)}</td>}
            <td className="py-1 pl-2">{t.lifted ? 'Div' : STEP_LABEL[t.step]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-1.5 border-t border-border pt-2.5" aria-label={title}>
      <h3 className="text-xs font-bold uppercase tracking-wider text-muted">{title}</h3>
      {children}
    </section>
  )
}

const Lines = ({ lines }: { lines: readonly string[] }) => lines.map((line) => <p key={line} className="text-xs">{line}</p>)

/** A division's own tiebreak between division mates level on record. */
function DivisionSection({ entry, memberId, name, division }: { entry: DivisionTie; memberId: string; name: Name; division: string }) {
  return (
    <Section title={`${division} tiebreaker`}>
      <p className="text-xs text-dim">{divisionIntro(entry.tie, division)}</p>
      <TieTable teams={entry.tie.teams} memberId={memberId} name={name} h2hTitle={`Record against the other tied ${division} teams`} />
      <Lines lines={levelLines(entry.tie.teams, name)} />
    </Section>
  )
}

/** True when a division's tie holds exactly the seeding tie's teams. */
const sameTeams = (entry: DivisionTie, tie: SeedTie) =>
  entry.tie.teams.length === tie.teams.length && entry.tie.teams.every((t) => tie.compared.includes(t.memberId))

/**
 * The tie the team's seed came from: the wild cards and seeds, or the byes. `shared` names the
 * division when its own tie was these same teams, so this one section stands for both.
 */
function SeedSection({ tie, memberId, name, divisionName, shared }: { tie: SeedTie; memberId: string; name: Name; divisionName: DivisionName; shared?: string }) {
  const compared = tie.compared.map((id) => tie.teams.find((t) => t.memberId === id)!)
  const division = (id: number) => divisionName(id) ?? 'Division'
  const title = shared !== undefined ? `${shared} and seeding tiebreaker` : tie.stage === 'byes' ? 'Byes tiebreaker' : 'Wild-card and seeding tiebreaker'
  return (
    <Section title={title}>
      <p className="text-xs text-dim">{shared === undefined ? tieIntro(tie) : sharedIntro(tie, shared)}</p>
      <TieTable teams={tie.teams} memberId={memberId} name={name} division={divisionName} h2hTitle="Record against the rest of the group" />
      <Lines lines={tie.circular ? circularLines(tie, name, division) : levelLines(compared, name)} />
    </Section>
  )
}

export function TiebreakDetail({ row, year, divisionName }: { row: SeedRow; year: string; divisionName: DivisionName }) {
  const name: Name = (id) => nameForYear(id, year) ?? id
  const { tie } = row
  const divisionTies = tie?.divisionTies ?? (row.divisionTie === undefined ? [] : [row.divisionTie])
  const shared = tie === undefined ? undefined : divisionTies.find((entry) => sameTeams(entry, tie))
  return (
    <div className="space-y-2.5">
      <p className="text-xs font-bold uppercase tracking-wider text-text">Why seed {row.seed}?</p>
      {divisionTies.filter((entry) => entry !== shared).map((entry) => (
        <DivisionSection key={entry.divisionId} entry={entry} memberId={row.memberId} name={name} division={divisionName(entry.divisionId) ?? 'Division'} />
      ))}
      {tie !== undefined && (
        <SeedSection
          tie={tie}
          memberId={row.memberId}
          name={name}
          divisionName={divisionName}
          {...(shared === undefined ? {} : { shared: divisionName(shared.divisionId) ?? 'Division' })}
        />
      )}
    </div>
  )
}
