import { provider, type PickMove, type SeasonData, type SeasonDrafts } from '@/empire/data'
import { pickValue, type PickValue } from '@/empire/selectors'

/** What it takes to value a pick: its draft, round and original team (a traded pick, or a second-chance pool pick). */
type PickRef = Pick<PickMove, 'season' | 'round'> & { originalRosterId: number | null; pickInRound?: number | null }
import { useAsyncData } from './useAsyncData'
import { useSeasons } from './useData'

interface PickContext {
  drafts: Map<string, SeasonDrafts>
  seasons: Map<string, SeasonData>
}

/** The drafts of the pick seasons there's data for, and the seasons before them (which order them). */
async function loadContext(pickYears: readonly string[], known: ReadonlySet<string>): Promise<PickContext> {
  const draftYears = pickYears.filter((y) => known.has(y))
  const seasonYears = pickYears.map((y) => String(Number(y) - 1)).filter((y) => known.has(y))
  const [drafts, seasons] = await Promise.all([
    Promise.all(draftYears.map(async (y) => [y, await provider.getDrafts(y)] as const)),
    Promise.all(seasonYears.map(async (y) => [y, await provider.getSeason(y)] as const)),
  ])
  return { drafts: new Map(drafts), seasons: new Map(seasons) }
}

/**
 * A function from a traded pick to what it became (see pickValue), once the drafts and seasons it
 * depends on have loaded; undefined until then. Only seasons the site has data for are asked for.
 */
export function usePickValues(picks: readonly PickRef[]): ((pick: PickRef) => PickValue) | undefined {
  const seasons = useSeasons()
  const known = new Set(seasons.data?.map((s) => s.year))
  const years = [...new Set(picks.map((p) => p.season))].sort()
  const context = useAsyncData(`pick-values:${years.join(',')}`, () => loadContext(years, known), seasons.data !== undefined && years.length > 0)
  if (years.length === 0) return () => ({ kind: 'future' })
  const ctx = context.data
  return ctx && ((pick) => pickValue(pick, ctx.drafts.get(pick.season), ctx.seasons.get(String(Number(pick.season) - 1))))
}
