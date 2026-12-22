import type { Manager } from './types'

/**
 * Every manager in league history, in order of first appearance. Hand-maintained: when someone
 * new joins, `npm run sync` stops and prints the line to add here (it never guesses an identity).
 *
 * First names and initials are ffu-web's (config/owners.ts there, matched by Sleeper account);
 * BauerS, CarterMcC and arcorey15 have none there yet, so they show by Sleeper name until filled
 * in. `sleeperName` is the CURRENT Sleeper display name; renames are why a season's snapshot can
 * differ (2020's "jlarson35" is ItsAllOgre's account).
 */
export const MANAGERS: readonly Manager[] = [
  { id: 'themurdockle', firstName: 'Jonathan', lastInitial: null, sleeperName: 'TheMurdockle', sleeperUserIds: ['331590801261883392'] },
  { id: 'yensen', firstName: 'Jensen', lastInitial: null, sleeperName: 'Yensen', sleeperUserIds: ['386791325690994688'] },
  { id: 'joshc94', firstName: 'Josh', lastInitial: null, sleeperName: 'JoshC94', sleeperUserIds: ['84006772809285632'] },
  { id: 'jvermeulen', firstName: 'Jake', lastInitial: null, sleeperName: 'jvermeulen', sleeperUserIds: ['396808818157182976'] },
  { id: 'arcorey15', firstName: null, lastInitial: null, sleeperName: 'arcorey15', sleeperUserIds: ['398552306884345856'] },
  { id: 'jacamart', firstName: 'Jacob', lastInitial: null, sleeperName: 'Jacamart', sleeperUserIds: ['399322397750124544'] },
  { id: 'dylanhallaback', firstName: 'Dylan', lastInitial: null, sleeperName: 'dylanhallaback', sleeperUserIds: ['399379352174768128'] },
  { id: 'bauers', firstName: null, lastInitial: null, sleeperName: 'BauerS', sleeperUserIds: ['399786030678466560'] },
  // The four 2019 originals who left after that season. Sleeper no longer lists them as owners of
  // their 2019 rosters; the sync recovers who ran each one from their moves (DECISIONS 2026-12-21).
  { id: 'dmandre161', firstName: 'Derek', lastInitial: 'A', sleeperName: 'Dmandre161', sleeperUserIds: ['398574272387297280'] },
  { id: 'tcooldagoat', firstName: 'Tyler', lastInitial: 'C', sleeperName: 'TCoolDaGoat', sleeperUserIds: ['399297882890440704'] },
  { id: 'cartermcc', firstName: null, lastInitial: null, sleeperName: 'CarterMcC', sleeperUserIds: ['399980088017350656'] },
  { id: 'dakoons86', firstName: 'Darien', lastInitial: null, sleeperName: 'DaKoons86', sleeperUserIds: ['398576262546735104'] },
  { id: 'davrilofkurth', firstName: 'Zach', lastInitial: 'L', sleeperName: 'DavrilOfKurth', sleeperUserIds: ['507633950666584064'] },
  { id: 'hershy4', firstName: 'Nathan', lastInitial: null, sleeperName: 'Hershy4', sleeperUserIds: ['462383465753473024'] },
  { id: 'jamauro', firstName: 'Marcus', lastInitial: null, sleeperName: 'Jamauro', sleeperUserIds: ['508719015656099840'] },
  { id: 'itsallogre', firstName: 'John', lastInitial: 'L', sleeperName: 'ItsAllOgre', sleeperUserIds: ['527884868880531456'] },
  { id: 'camdelphia', firstName: 'Cam', lastInitial: null, sleeperName: 'CamDelphia', sleeperUserIds: ['465884883869233152'] },
  { id: 'extremesolution', firstName: 'Ashton', lastInitial: null, sleeperName: 'ExtremeSolution', sleeperUserIds: ['467553389673181184'] },
  { id: 'mitchreeves1887', firstName: 'Mitch', lastInitial: null, sleeperName: 'mitchreeves1887', sleeperUserIds: ['804551335088361472'] },
  { id: 'bobbylight4893', firstName: 'Bob', lastInitial: null, sleeperName: 'bobbylight4893', sleeperUserIds: ['856248808915480576'] },
  { id: 'showbizkitten', firstName: 'Austin', lastInitial: null, sleeperName: 'ShowBizKitten', sleeperUserIds: ['860973514839199744'] },
  { id: 'pressthecot', firstName: 'Andrew', lastInitial: null, sleeperName: 'Pressthecot', sleeperUserIds: ['470715135581745152'] },
  { id: 'tboiz', firstName: 'Tyler', lastInitial: 'S', sleeperName: 'tboiz', sleeperUserIds: ['865323291064291328'] },
]

const BY_ID = new Map(MANAGERS.map((m) => [m.id, m]))
const BY_SLEEPER_ID = new Map(MANAGERS.flatMap((m) => m.sleeperUserIds.map((sid) => [sid, m] as const)))

export function getManager(id: string): Manager | undefined {
  return BY_ID.get(id)
}

/** The manager behind a Sleeper account, or undefined for someone not registered yet. */
export function managerBySleeperId(sleeperUserId: string): Manager | undefined {
  return BY_SLEEPER_ID.get(sleeperUserId)
}
