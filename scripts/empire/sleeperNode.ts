// The sync script's Sleeper transport: Node's fetch, a retry for the odd dropped request, and one
// read per path per run (seasons share draft and player reads).
import type { SleeperGet } from '@/empire/data/sleeper'

const API = 'https://api.sleeper.app/v1'
const ATTEMPTS = 3

const cache = new Map<string, Promise<unknown>>()

async function fetchJson(path: string): Promise<unknown> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(`${API}${path}`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return await res.json()
    } catch (err) {
      if (attempt >= ATTEMPTS) throw new Error(`Sleeper ${path}: ${err instanceof Error ? err.message : String(err)}`, { cause: err })
      await new Promise((r) => setTimeout(r, 500 * attempt))
    }
  }
}

export const sleeperGet: SleeperGet = <T,>(path: string) => {
  let hit = cache.get(path)
  if (!hit) {
    hit = fetchJson(path)
    cache.set(path, hit)
  }
  return hit as Promise<T>
}
