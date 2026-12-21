// Position badge colors (one home): ffu-web's semantic position colors, kept identical across the two sites.
const POS_COLOR: Record<string, string> = {
  QB: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  RB: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  WR: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  TE: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300',
  K: 'bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300',
  DEF: 'bg-[#e8d6bd] text-[#5b4636] dark:bg-[#5b4636]/40 dark:text-[#d4b48c]',
  FLEX: 'bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300',
  SUPER_FLEX: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
}

const posClass = (p: string) => POS_COLOR[p] ?? 'bg-surface-2 text-muted'

const SLOT_LABEL: Record<string, string> = { SUPER_FLEX: 'SF' }

/** A lineup slot as a short badge label. */
const slotLabel = (slot: string) => SLOT_LABEL[slot] ?? slot

export function PosBadge({ pos }: { pos: string }) {
  return <span className={`inline-block min-w-8 px-1.5 py-0.5 text-center text-[11px] font-semibold ${posClass(pos)}`}>{slotLabel(pos)}</span>
}
