import type { SleeperGet } from './sleeper'

// The browser's transport for Sleeper's public API (the live season). One promise per url, in
// flight or recently settled, so the home page's scores and a box score opened beside them share
// one read. Adapted from ffu-web's sleeperApi.ts, where these cache rules were measured.

const API = 'https://api.sleeper.app/v1'

/** Sleeper's CDN holds league reads ~60s anyway, so asking again sooner gains nothing. */
const MAX_AGE_MS = 60_000

const recent = new Map<string, { startedAt: number; promise: Promise<unknown> }>()

/** Empties the cache. For tests, whose stubbed fetch changes between cases. */
export function clearSleeperCache(): void {
  recent.clear()
}

async function request<T>(path: string, fresh: boolean): Promise<T> {
  // `fresh` must get past two caches: the browser's (no-store) and Sleeper's CDN, which only a
  // distinct url gets past.
  const res = fresh ? await fetch(`${API}${path}?_=${Date.now()}`, { cache: 'no-store' }) : await fetch(`${API}${path}`)
  if (!res.ok) throw new Error(`Sleeper ${path}: HTTP ${res.status}`)
  return res.json() as Promise<T>
}

/**
 * `fresh`: a week being scored right now. `final`: an answer that won't change during a visit (a
 * finished week), kept for good once read.
 */
export const sleeperGet: SleeperGet = <T,>(path: string, { fresh = false, final = false } = {}) => {
  const hit = recent.get(path)
  if (!fresh && hit && (final || Date.now() - hit.startedAt < MAX_AGE_MS)) return hit.promise as Promise<T>
  const entry = { startedAt: Date.now(), promise: request<T>(path, fresh) }
  recent.set(path, entry)
  entry.promise.catch(() => recent.get(path) === entry && recent.delete(path))
  return entry.promise
}
