import { PLAYOFF_FIELD } from '@/config'

// The league's seeding rules in plain words, beside the machine that applies them. The rules
// themselves live in selectors/playoffSeeding.ts; this is their description, so keep the two in step.
export function SeedingRules() {
  const { teams, byes, divisionWinnerSeeds } = PLAYOFF_FIELD
  return (
    <aside aria-labelledby="seeding-rules" className="border border-border bg-surface p-4 text-sm">
      <h2 id="seeding-rules" className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">
        How seeds are set
      </h2>
      <ol className="list-decimal space-y-1 pl-5 text-dim">
        <li>
          Seeds 1–{divisionWinnerSeeds} go to the {divisionWinnerSeeds} best division winners, who get first-round byes
          {byes === divisionWinnerSeeds ? '' : ` (the top ${byes} seeds have byes)`}.
        </li>
        <li>
          The other division winner is in. The remaining spots go to the best teams that did not win
          their division (the wild cards), whatever their division.
        </li>
        <li>
          Seeds {divisionWinnerSeeds + 1}–{teams} rank those teams by record, then everyone else follows.
        </li>
        <li>
          Teams level on record are compared all at once: head to head as a record against all the tied teams (<b>H2H</b>),
          then points for (<b>PF</b>), then whoever picked later in the first round of the draft (<b>Draft</b>). Each
          division's own standings are settled first, the same way. If the all-at-once order contradicts them, the
          comparison is circular, and the whole group goes to points for instead, each division winner kept above
          its division mates (<b>Div</b>).
        </li>
      </ol>
      <p className="mt-3 text-xs text-muted">
        A picked game adds a win and a loss but no points, so a points-for tiebreak uses the points scored so far.
      </p>
    </aside>
  )
}
