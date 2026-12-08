import type { TeamLine } from '@/selectors'
import { recordLabel } from '../format'
import { teamName, type WalkContext } from './seedingShared'

/** A team in the walkthrough: its name, then (optionally) its division and record, quieter. */
export function TeamTag({ line, ctx, division = true, record = true, strong = false }: {
  line: TeamLine
  ctx: WalkContext
  division?: boolean
  record?: boolean
  strong?: boolean
}) {
  const focused = line.memberId === ctx.focusId
  const divisionName = division ? ctx.divisionName(line.divisionId) : undefined
  const detail = [divisionName, record ? recordLabel(line) : undefined].filter((d) => d !== undefined).join(', ')
  return (
    <span className={`whitespace-nowrap ${focused ? 'bg-pick px-0.5 ring-1 ring-accent' : ''}`}>
      <span className={strong ? 'font-bold text-text' : 'text-text'}>{teamName(line.memberId, ctx.year)}</span>
      {detail !== '' && <span className="text-muted"> ({detail})</span>}
    </span>
  )
}
