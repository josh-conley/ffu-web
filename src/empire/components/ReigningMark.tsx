import { FaCrown } from 'react-icons/fa'

/**
 * The gold crown beside the defending champion's name. It matters because a second title in a row
 * ends the league (selectors/reigning.ts); the tooltip and the screen-reader text say so.
 */
export function ReigningMark({ year }: { year: string }) {
  const text = `Defending champion (won ${Number(year) - 1}): winning again ends the league`
  return (
    <span title={text} className="ml-1.5 inline-flex shrink-0 align-[-1px] text-notable">
      <FaCrown aria-hidden className="size-3.5" />
      <span className="sr-only">{text}</span>
    </span>
  )
}
