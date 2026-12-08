import type { ReactNode } from 'react'
import type { DivisionStep, Ranked, SeedingWalkthrough as Walkthrough, Tie } from '@/selectors'
import { MergePlaces } from './MergePlaces'
import { TieTable } from './TieTable'
import { stepId, type WalkContext, type WalkStep } from './seedingShared'
import { TeamTag } from './TeamTag'

// How the seeds on the page were set, step by step, in the bylaws' order (as amended: tiebreakers
// within each division first, then across divisions). Each step states its rule and then shows the
// working for the current standings and picks, every tie in full. It replaces a per-team popover,
// which could only show a team's own ties and never the comparisons around them.
//
// The working comes from the same pass that seeds the table (selectors/playoffSeeding.ts), so the
// two can't disagree.

function Step({ step, n, title, rule, children }: { step: WalkStep; n: number; title: string; rule: ReactNode; children: ReactNode }) {
  return (
    <section id={stepId(step)} aria-labelledby={`${stepId(step)}-title`} className="scroll-mt-24 space-y-2 border-t border-border pt-4">
      <h3 id={`${stepId(step)}-title`} className="text-sm font-bold uppercase tracking-wide">
        <span className="text-muted">{n}.</span> {title}
      </h3>
      <p className="text-xs text-dim">{rule}</p>
      {children}
    </section>
  )
}

/** Each tie once: everyone in a tie shares its teams list. */
const distinct = (ties: readonly (Tie | undefined)[]) => [...new Map(ties.flatMap((t) => (t === undefined ? [] : [[t.teams, t] as const]))).values()]

function Division({ step, ctx }: { step: DivisionStep; ctx: WalkContext }) {
  return (
    <div className="space-y-1.5">
      <h4 className="text-xs font-bold uppercase tracking-wider text-text">{ctx.divisionName(step.divisionId)}</h4>
      <ol className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {step.order.map((line, i) => (
          <li key={line.memberId}>
            <span className="tabular-nums text-muted">{i + 1}.</span> <TeamTag line={line} ctx={ctx} division={false} strong={i === 0} />
          </li>
        ))}
      </ol>
      {step.ties.map((tie) => (
        <TieTable key={tie.teams.map((t) => t.memberId).join()} tie={tie} ctx={ctx} />
      ))}
    </div>
  )
}

function Byes({ winners, seeds, ctx }: { winners: readonly Ranked[]; seeds: number; ctx: WalkContext }) {
  return (
    <div className="space-y-2">
      <ol className="space-y-1 text-sm">
        {winners.map((r, i) => (
          <li key={r.line.memberId} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-2">
            <span className="text-xs font-bold uppercase tracking-wide text-muted">{i < seeds ? `Seed ${i + 1}` : 'In'}</span>
            <span>
              <TeamTag line={r.line} ctx={ctx} strong={i < seeds} />
              {i >= seeds && <span className="text-xs text-muted"> — seeded in step 4</span>}
            </span>
          </li>
        ))}
      </ol>
      {distinct(winners.map((r) => r.tie)).map((tie) => (
        <TieTable key={tie.teams.map((t) => t.memberId).join()} tie={tie} ctx={ctx} />
      ))}
    </div>
  )
}

export function SeedingWalkthrough({ walkthrough, ctx }: { walkthrough: Walkthrough; ctx: WalkContext }) {
  const { field, divisions, winners, wildCards, seeding } = walkthrough
  const byes = field.divisionWinnerSeeds
  const lastSeed = seeding.firstSeed + seeding.places.length - 1
  const shownRace = wildCards.places.slice(0, wildCards.spots + 1)
  const rest = wildCards.places.slice(wildCards.spots).map((p) => p[0]!.line)
  return (
    <section aria-labelledby="seeding-walkthrough" className="space-y-4 border border-border bg-surface p-4">
      <div className="space-y-1">
        <h2 id="seeding-walkthrough" className="text-sm font-bold uppercase tracking-wide">How these seeds were set</h2>
        <p className="text-xs text-dim">
          Teams are ranked by record. A tie on record goes to head to head, as a record against all the tied teams (<b>H2H</b>),
          then points for (<b>PF</b>), then whoever picked later in the first round of the draft (<b>Draft</b>). A tie is broken
          once: teams it leaves level keep the order it gave them.
        </p>
      </div>
      <Step step="divisions" n={1} title="Division standings" rule="Each division is sorted on its own first, every tiebreaker used, before any team is compared with another division. The team on top wins the division.">
        {divisions.map((d) => <Division key={d.divisionId} step={d} ctx={ctx} />)}
      </Step>
      <Step step="byes" n={2} title="Byes" rule={`The division winners are compared with each other. The best ${byes} take seeds 1–${byes} and first-round byes; the other winner is in the playoffs.`}>
        <Byes winners={winners} seeds={byes} ctx={ctx} />
      </Step>
      <Step step="wildCards" n={3} title="Wild cards" rule={`The other division winner set aside, the ${wildCards.spots} remaining spots go to the best teams that did not win their division, from any division. Each place compares the best remaining team of every division, so no team passes a division rival sorted above it in step 1.`}>
        <MergePlaces places={shownRace} ctx={ctx} earlier="the tie above" label={(i) => (i < wildCards.spots ? `Wild card ${i + 1}` : 'First out')} />
      </Step>
      <Step step="seeding" n={4} title={`Seeds ${seeding.firstSeed}–${lastSeed}`} rule="The other division winner comes back, and it and the wild cards are seeded the same way, place by place. A division winner always seeds above its own division's wild cards.">
        <MergePlaces places={seeding.places} ctx={ctx} earlier="the wild-card race" label={(i) => `Seed ${seeding.firstSeed + i}`} />
      </Step>
      {rest.length > 0 && (
        <Step step="consolation" n={5} title={`Seeds ${lastSeed + 1}–${lastSeed + rest.length}`} rule="The rest play the consolation bracket, seeded in the order of the wild-card race.">
          <ol className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {rest.map((line, i) => (
              <li key={line.memberId}>
                <span className="tabular-nums text-muted">{lastSeed + 1 + i}.</span> <TeamTag line={line} ctx={ctx} />
              </li>
            ))}
          </ol>
        </Step>
      )}
      <p className="text-xs text-muted">A picked game adds a win and a loss but no points, so a points-for tiebreak uses the points scored so far.</p>
    </section>
  )
}
