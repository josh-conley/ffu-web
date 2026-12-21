import type { ReactNode } from 'react'

/**
 * The draft board's frame (as in ffu-web): a bordered tile that breaks out to near-full width under
 * an accent rule, holding a fixed-layout table that scrolls sideways with the round rail pinned.
 */
export function BoardFrame({ columns, head, body }: { columns: number; head: ReactNode; body: ReactNode }) {
  return (
    <div className="mx-[calc(50%-50vw+1rem)] border border-border bg-surface shadow-sm">
      <div className="h-1.5 bg-accent" />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[64rem] table-fixed border-collapse text-xs">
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
