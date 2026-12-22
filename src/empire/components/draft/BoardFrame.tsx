import type { ReactNode } from 'react'

/** A full board's narrowest (it scrolls sideways below this), as in ffu-web: 12 slots and the round rail. */
const FULL_BOARD_MIN = '64rem'

/**
 * The draft board's frame (as in ffu-web): a bordered tile that breaks out to near-full width under
 * an accent rule, holding a fixed-layout table that scrolls sideways with the round rail pinned.
 *
 * Every board's cells are the same size, whatever its number of columns: `columns` of `of` (the
 * league's 12) take that share of a full board's width, and the frame shrinks to fit, so a
 * four-team second-chance board has cells exactly as wide as a rookie draft's. `--rail` is the
 * round rail's width.
 */
export function BoardFrame({ columns, of = columns, head, body }: { columns: number; of?: number; head: ReactNode; body: ReactNode }) {
  const share = columns / of
  const minWidth = `calc(var(--rail) + (${FULL_BOARD_MIN} - var(--rail)) * ${share})`
  const width = `min(100%, max(calc(var(--rail) + (100% - var(--rail)) * ${share}), ${minWidth}))`
  return (
    <div className="mx-[calc(50%-50vw+1rem)] [--rail:2rem] sm:[--rail:2.5rem]">
      <div className="border border-border bg-surface shadow-sm" style={{ width }}>
        <div className="h-1.5 bg-accent" />
        <div className="overflow-x-auto">
          <table className="w-full table-fixed border-collapse text-xs" style={{ minWidth }}>
            <colgroup>
              <col className="w-[var(--rail)]" />
              {Array.from({ length: columns }, (_, i) => (
                <col key={i} />
              ))}
            </colgroup>
            <thead>{head}</thead>
            <tbody>{body}</tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
