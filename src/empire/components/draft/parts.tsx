import { posClass } from '@/empire/components/positions'

/** The board's top-left corner ("Rd"), pinned on horizontal scroll. */
export function RoundRailCorner() {
  return <th className="sticky left-0 z-10 border-r border-border bg-surface-2 px-0.5 py-1 text-center text-[9px] font-bold uppercase tracking-wider text-muted sm:px-1">Rd</th>
}

/** A team's column nameplate: the team as of the draft and who ran it. Click to spotlight its picks. */
export function TeamHeader({ name, username, selected, dimmed, onToggle }: { name: string; username: string | null; selected: boolean; dimmed: boolean; onToggle: () => void }) {
  return (
    <th scope="col" className="bg-surface-2 p-0 align-top">
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={selected}
        className={`flex w-full flex-col items-center gap-0.5 px-1 py-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${dimmed ? 'opacity-40' : 'hover:bg-surface'}`}
      >
        <span className="max-w-full truncate text-[11px] font-extrabold uppercase leading-tight tracking-tight" title={name}>
          {name}
        </span>
        {/* The username line is always there (blank when the team's name already is the username),
            so every header, on every board, is the same height. */}
        <span className="max-w-full truncate text-[10px] font-medium normal-case text-muted">{username ?? '\u00a0'}</span>
      </button>
    </th>
  )
}

/** The round rail (pinned): the round, and the direction it runs in a snake draft. */
export function RoundLabel({ round, snake }: { round: number; snake: boolean }) {
  return (
    <th scope="row" className="sticky left-0 z-10 border-b border-r border-border bg-surface-2 px-0.5 py-1 text-center align-middle sm:px-1">
      <div className="font-mono text-xs font-black tabular-nums text-accent">{round}</div>
      {snake && (
        <div aria-hidden className="text-[9px] leading-none text-muted">
          {round % 2 === 1 ? '→' : '←'}
        </div>
      )}
    </th>
  )
}

/** The position color key, so the board's colors read at a glance. */
export function PositionLegend({ positions }: { positions: readonly string[] }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {positions.map((p) => (
        <span key={p} className={`px-1.5 py-0.5 text-[10px] font-bold ${posClass(p)}`}>
          {p}
        </span>
      ))}
    </div>
  )
}
