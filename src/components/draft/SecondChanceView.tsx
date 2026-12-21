import type { SeasonData, SecondChanceDraft } from '@/data'
import { rosterName } from '@/selectors'
import { SecondChanceBoard } from './SecondChanceBoard'
import { SecondChanceList } from './SecondChanceList'

const DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

/** A second-chance draft: what it was, then its selections as a board or a list. */
export function SecondChanceView({ season, draft, view }: { season: SeasonData; draft: SecondChanceDraft; view: 'board' | 'list' }) {
  const applied = draft.appliedOn ? ` and applied in Sleeper on ${DATE.format(new Date(`${draft.appliedOn}T00:00:00Z`))}` : ''
  return (
    <>
      <p className="max-w-3xl text-sm text-muted">
        Before the {draft.year} season, {draft.teams.map((r) => rosterName(season, r)).join(', ')} pooled their rosters and picks and redrafted them: the rosters of
        new members, plus those of existing members who opted in. Held in Google Sheets{applied}. The sheets keep each team&apos;s selections round by round, not the order
        within a round.
      </p>
      {view === 'board' ? <SecondChanceBoard season={season} draft={draft} /> : <SecondChanceList season={season} draft={draft} />}
    </>
  )
}
