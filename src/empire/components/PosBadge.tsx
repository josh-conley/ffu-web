import { posClass, slotLabel } from './positions'

/** A position or lineup slot as a small colored badge. */
export function PosBadge({ pos }: { pos: string }) {
  return <span className={`inline-block min-w-8 px-1.5 py-0.5 text-center text-[11px] font-semibold ${posClass(pos)}`}>{slotLabel(pos)}</span>
}
