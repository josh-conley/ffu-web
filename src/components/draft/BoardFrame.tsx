import type { ReactNode } from 'react'

/**
 * The draft board's frame (as in ffu-web): a bordered tile that breaks out to near-full width under
 * an accent rule, holding a fixed-layout table that scrolls sideways with the round rail pinned.
 */
/** `minWidth` (rem): below it the board scrolls sideways; 64 suits a 12-team draft. */
export function BoardFrame({ columns, head, body, minWidth = 64 }: { columns: number; head: ReactNode; body: ReactNode; minWidth?: number }) {
  return (
    <div className="mx-[calc(50%-50vw+1rem)] border border-border bg-surface shadow-sm">
      <div className="h-1.5 bg-accent" />
      <div className="overflow-x-auto">
        <table className="w-full table-fixed border-collapse text-xs" style={{ minWidth: `${minWidth}rem` }}>
          <colgroup>
            <col className="w-8 sm:w-10" />
            {Array.from({ length: columns }, (_, i) => (
              <col key={i} />
            ))}
          </colgroup>
          <thead>{head}</thead>
          <tbody>{body}</tbody>
        </table>
      </div>
    </div>
  )
}
