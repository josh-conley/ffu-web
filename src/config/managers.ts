import type { Manager } from './types'

/**
 * Every manager in league history, in order of first appearance. Hand-maintained: when someone
 * new joins, `npm run sync` stops and prints the line to add here (it never guesses an identity).
 *
 * Names are each person's CURRENT Sleeper display name; Sleeper renames are why a season's
 * snapshot can differ (2020's "jlarson35" is ItsAllOgre's account).
 */
export const MANAGERS: readonly Manager[] = [
  { id: 'themurdockle', name: 'TheMurdockle', sleeperUserIds: ['331590801261883392'] },
  { id: 'yensen', name: 'Yensen', sleeperUserIds: ['386791325690994688'] },
  { id: 'joshc94', name: 'JoshC94', sleeperUserIds: ['84006772809285632'] },
  { id: 'jvermeulen', name: 'jvermeulen', sleeperUserIds: ['396808818157182976'] },
  { id: 'arcorey15', name: 'arcorey15', sleeperUserIds: ['398552306884345856'] },
  { id: 'jacamart', name: 'Jacamart', sleeperUserIds: ['399322397750124544'] },
  { id: 'dylanhallaback', name: 'dylanhallaback', sleeperUserIds: ['399379352174768128'] },
  { id: 'bauers', name: 'BauerS', sleeperUserIds: ['399786030678466560'] },
  // The four 2019 originals who left after that season. Sleeper no longer lists them as owners of
  // their 2019 rosters; the sync recovers who ran each one from their moves (DECISIONS 2026-12-21).
  { id: 'dmandre161', name: 'Dmandre161', sleeperUserIds: ['398574272387297280'] },
  { id: 'tcooldagoat', name: 'TCoolDaGoat', sleeperUserIds: ['399297882890440704'] },
  { id: 'cartermcc', name: 'CarterMcC', sleeperUserIds: ['399980088017350656'] },
  { id: 'dakoons86', name: 'DaKoons86', sleeperUserIds: ['398576262546735104'] },
  { id: 'davrilofkurth', name: 'DavrilOfKurth', sleeperUserIds: ['507633950666584064'] },
  { id: 'hershy4', name: 'Hershy4', sleeperUserIds: ['462383465753473024'] },
  { id: 'jamauro', name: 'Jamauro', sleeperUserIds: ['508719015656099840'] },
  { id: 'itsallogre', name: 'ItsAllOgre', sleeperUserIds: ['527884868880531456'] },
  { id: 'camdelphia', name: 'CamDelphia', sleeperUserIds: ['465884883869233152'] },
  { id: 'extremesolution', name: 'ExtremeSolution', sleeperUserIds: ['467553389673181184'] },
  { id: 'mitchreeves1887', name: 'mitchreeves1887', sleeperUserIds: ['804551335088361472'] },
  { id: 'bobbylight4893', name: 'bobbylight4893', sleeperUserIds: ['856248808915480576'] },
  { id: 'showbizkitten', name: 'ShowBizKitten', sleeperUserIds: ['860973514839199744'] },
  { id: 'pressthecot', name: 'Pressthecot', sleeperUserIds: ['470715135581745152'] },
  { id: 'tboiz', name: 'tboiz', sleeperUserIds: ['865323291064291328'] },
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
