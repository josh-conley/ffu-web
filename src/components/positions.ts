// Position colors, one home: ffu-web's semantic position palette, identical across the two sites.
// The soft badge (posClass), the saturated nameplate bar (posBar) and a pale fill (posTint).

const POS_COLOR: Record<string, string> = {
  QB: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  RB: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  WR: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  TE: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300',
  K: 'bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300',
  DEF: 'bg-[#e8d6bd] text-[#5b4636] dark:bg-[#5b4636]/40 dark:text-[#d4b48c]',
  FLEX: 'bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300',
  SUPER_FLEX: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  // Defensive backs (Sleeper lists a two-way player like Travis Hunter as DB): pink, clear of QB's red.
  DB: 'bg-pink-100 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300',
}

const POS_BAR: Record<string, string> = {
  QB: 'bg-red-300 text-slate-900 dark:bg-red-700 dark:text-white',
  RB: 'bg-emerald-300 text-slate-900 dark:bg-emerald-700 dark:text-white',
  WR: 'bg-sky-300 text-slate-900 dark:bg-sky-700 dark:text-white',
  TE: 'bg-yellow-300 text-slate-900 dark:bg-yellow-700 dark:text-white',
  K: 'bg-purple-300 text-slate-900 dark:bg-purple-700 dark:text-white',
  DEF: 'bg-[#d4b48c] text-slate-900 dark:bg-[#5b4636] dark:text-white',
  DB: 'bg-pink-300 text-slate-900 dark:bg-pink-700 dark:text-white',
}

const POS_TINT: Record<string, string> = {
  QB: 'bg-red-50 dark:bg-red-500/10',
  RB: 'bg-emerald-50 dark:bg-emerald-500/10',
  WR: 'bg-sky-50 dark:bg-sky-500/10',
  TE: 'bg-yellow-50 dark:bg-yellow-500/10',
  K: 'bg-purple-50 dark:bg-purple-500/10',
  DEF: 'bg-[#f2e9db] dark:bg-[#5b4636]/20',
  DB: 'bg-pink-50 dark:bg-pink-500/10',
}

export const posClass = (p: string) => POS_COLOR[p] ?? 'bg-surface-2 text-muted'
export const posBar = (p: string) => POS_BAR[p] ?? 'bg-surface-2 text-text'
export const posTint = (p: string) => POS_TINT[p] ?? 'bg-surface'

const SLOT_LABEL: Record<string, string> = { SUPER_FLEX: 'SF' }

/** A lineup slot as a short badge label. */
export const slotLabel = (slot: string) => SLOT_LABEL[slot] ?? slot
