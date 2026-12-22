import type { SeasonData, SecondChanceDraft } from '@/empire/data'
import { SecondChanceBoard } from './SecondChanceBoard'
import { SecondChanceList } from './SecondChanceList'

const DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

/** A second-chance draft: what it was, then its selections as a board or a list. */
export function SecondChanceView({ season, draft, view }: { season: SeasonData; draft: SecondChanceDraft; view: 'board' | 'list' }) {
  const applied = draft.appliedOn ? `, applied ${DATE.format(new Date(`${draft.appliedOn}T00:00:00Z`))}` : ''
  return (
    <>
      <p className="text-sm text-muted">
        Redrafted in Google Sheets{applied}. Pick order within a round wasn&apos;t kept.
      </p>
      {view === 'board' ? <SecondChanceBoard season={season} draft={draft} /> : <SecondChanceList season={season} draft={draft} />}
    </>
  )
}
