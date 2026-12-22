// Small display formatters, one home each. Framework-free so selectors can use them too.
import type { TeamRecord } from '@/empire/data/types'

const SUFFIX = ['th', 'st', 'nd', 'rd']

/** English ordinal: 1 → "1st", 12 → "12th", 23 → "23rd". */
export function ordinal(n: number): string {
  const v = n % 100
  return `${n}${SUFFIX[(v - 20) % 10] ?? SUFFIX[v] ?? SUFFIX[0]}`
}

const POINTS = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Fantasy points to the hundredth, grouped: 13662.5 → "13,662.50". The one points format. */
export function formatPoints(n: number): string {
  return POINTS.format(n)
}

/** "7-6", or "7-6-1" when there are ties. */
export function recordLabel({ wins, losses, ties }: TeamRecord): string {
  return ties > 0 ? `${wins}-${losses}-${ties}` : `${wins}-${losses}`
}

/** A run of seasons: "2021–25", or one year. */
export function yearSpan(first: string, last: string): string {
  return first === last ? first : `${first}–${last.slice(2)}`
}

/** Seasons as runs, gaps shown: ["2019","2023","2024"] → "2019, 2023–24". */
export function yearRuns(years: readonly string[]): string {
  const sorted = [...new Set(years)].sort()
  const runs: [string, string][] = []
  for (const y of sorted) {
    const last = runs.at(-1)
    if (last && Number(y) === Number(last[1]) + 1) last[1] = y
    else runs.push([y, y])
  }
  return runs.map(([a, b]) => yearSpan(a, b)).join(', ')
}

const DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

/** "Mar 5, 2023", in the viewer's timezone. */
export function formatDate(epochMs: number): string {
  return DATE.format(new Date(epochMs))
}
