import type { Guard } from '@/empire/lib/guard'
import type { EmpireDataProvider } from './provider'
import type { PlayerMap, SeasonData, SeasonDrafts, SeasonLineups, SeasonSummary, SeasonTransactions, SecondChanceDraft } from './types'
import { assertDrafts, assertLineups, assertManifest, assertPlayers, assertSeason, assertSecondChance, assertTransactions } from './validate'

/** public/data, served at the site root (Vite base '/'). */
const BASE = '/empire/data'

/**
 * Reads the files `npm run sync` writes to public/data. One in-flight promise per path, so every
 * reader of a file shares one fetch; each file is checked against its shape as it arrives.
 */
export class StaticProvider implements EmpireDataProvider {
  private readonly cache = new Map<string, Promise<unknown>>()

  private load<T>(path: string, guard: Guard<T>): Promise<T> {
    let hit = this.cache.get(path) as Promise<T> | undefined
    if (!hit) {
      hit = (async () => {
        const res = await fetch(`${BASE}${path}`)
        if (!res.ok) throw new Error(`Couldn't load ${path} (HTTP ${res.status})`)
        return guard(await res.json(), path)
      })()
      this.cache.set(path, hit)
      // A failed read isn't kept: the next one retries.
      hit.catch(() => this.cache.get(path) === hit && this.cache.delete(path))
    }
    return hit
  }

  async getSeasons(): Promise<SeasonSummary[]> {
    return (await this.load('/seasons.json', assertManifest)).seasons
  }

  getSeason(year: string): Promise<SeasonData> {
    return this.load(`/${year}/season.json`, assertSeason)
  }

  getLineups(year: string): Promise<SeasonLineups> {
    return this.load(`/${year}/lineups.json`, assertLineups)
  }

  getDrafts(year: string): Promise<SeasonDrafts> {
    return this.load(`/${year}/drafts.json`, assertDrafts)
  }

  getTransactions(year: string): Promise<SeasonTransactions> {
    return this.load(`/${year}/transactions.json`, assertTransactions)
  }

  getPlayers(): Promise<PlayerMap> {
    return this.load('/players.json', assertPlayers)
  }

  async getSecondChanceDrafts(): Promise<SecondChanceDraft[]> {
    return (await this.load('/second-chance.json', assertSecondChance)).drafts
  }
}
