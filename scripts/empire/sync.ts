// `npm run sync [-- --year 2026]`: pulls the league from Sleeper into public/empire/data, one folder per
// season (season, lineups, drafts, transactions), plus the season manifest and a trimmed player
// map. Every season by default; --year re-pulls just one (the others are read back from disk for
// the manifest and player map). Uses the app's own normalizers (src/data/sleeper), so the files
// are exactly what the live provider would build in the browser.
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises'
import { SEASONS } from '@/empire/config'
import { referencedPlayerIds, trimPlayers, type RawPlayer } from '@/empire/data/sleeper'
import type { SeasonData, SeasonDrafts, SeasonLineups, SeasonSummary, SeasonTransactions } from '@/empire/data/types'
import { seasonDiscrepancies } from '@/empire/selectors/consistency'
import { syncSeason, type SyncedSeason } from './syncSeason.ts'
import { sleeperGet } from './sleeperNode.ts'

const OUT = 'public/empire/data'
const PLAYER_DB = '.cache/players-nfl.json'
const PLAYER_DB_MAX_AGE_MS = 24 * 60 * 60 * 1000

async function writeJson(path: string, value: unknown): Promise<void> {
  await writeFile(path, `${JSON.stringify(value)}\n`)
}

async function readJson<T>(path: string): Promise<T> {
  return JSON.parse(await readFile(path, 'utf8')) as T
}

async function writeSeason(s: SyncedSeason): Promise<void> {
  const dir = `${OUT}/${s.season.year}`
  await mkdir(dir, { recursive: true })
  await writeJson(`${dir}/season.json`, s.season)
  await writeJson(`${dir}/lineups.json`, s.lineups)
  await writeJson(`${dir}/drafts.json`, s.drafts)
  await writeJson(`${dir}/transactions.json`, s.transactions)
}

/** Sleeper's whole player database, downloaded at most once a day into the gitignored .cache. */
async function playerDatabase(): Promise<Record<string, RawPlayer>> {
  const fresh = await stat(PLAYER_DB).then((s) => Date.now() - s.mtimeMs < PLAYER_DB_MAX_AGE_MS, () => false)
  if (!fresh) {
    await mkdir('.cache', { recursive: true })
    await writeJson(PLAYER_DB, await sleeperGet('/players/nfl'))
  }
  return readJson(PLAYER_DB)
}

async function syncedYears(): Promise<string[]> {
  const entries = await readdir(OUT, { withFileTypes: true })
  return entries.filter((e) => e.isDirectory() && /^\d{4}$/.test(e.name)).map((e) => e.name).sort()
}

/** The manifest and the player map cover every synced season, not just the ones pulled this run. */
async function writeSharedFiles(): Promise<void> {
  const years = await syncedYears()
  const ids = new Set<string>()
  for (const year of years) {
    const [lineups, drafts, transactions] = await Promise.all([
      readJson<SeasonLineups>(`${OUT}/${year}/lineups.json`),
      readJson<SeasonDrafts>(`${OUT}/${year}/drafts.json`),
      readJson<SeasonTransactions>(`${OUT}/${year}/transactions.json`),
    ])
    for (const id of referencedPlayerIds(lineups, drafts, transactions)) ids.add(id)
  }
  await writeJson(`${OUT}/players.json`, trimPlayers(await playerDatabase(), ids))
  const seasons: SeasonSummary[] = []
  for (const year of years) seasons.push({ year, status: (await readJson<SeasonData>(`${OUT}/${year}/season.json`)).status })
  await writeJson(`${OUT}/seasons.json`, { schemaVersion: 1, seasons })
}

function requestedYears(): string[] {
  const i = process.argv.indexOf('--year')
  if (i === -1) return SEASONS.map((s) => s.year)
  const year = process.argv[i + 1]
  if (!year || !SEASONS.some((s) => s.year === year)) throw new Error(`--year must be one of ${SEASONS.map((s) => s.year).join(', ')}`)
  return [year]
}

async function main(): Promise<void> {
  const problems: string[] = []
  for (const year of requestedYears()) {
    const synced = await syncSeason(year)
    await writeSeason(synced)
    problems.push(...seasonDiscrepancies(synced.season))
    console.log(`${year}: ${synced.season.games.length} games, ${synced.drafts.drafts.length} drafts, ${synced.transactions.transactions.length} transactions`)
  }
  await writeSharedFiles()
  for (const p of problems) console.warn(`check: ${p}`)
  console.log(problems.length === 0 ? 'All seasons consistent with Sleeper.' : `${problems.length} discrepancies (see above).`)
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
