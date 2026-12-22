import type { BracketMatch } from '@/empire/data/types'

/**
 * The teams sitting out a bracket's round on a bye: those placed straight into the next round (a
 * slot no earlier match feeds). In this league that's round 1's top two seeds in the winners
 * bracket, and two teams in the losers bracket.
 */
export function byeTeams(bracket: readonly BracketMatch[], round: number): number[] {
  return bracket.filter((m) => m.round === round + 1).flatMap((m) => m.rosterIds.filter((id, i): id is number => id !== null && m.sources[i] === null))
}

/** Whether a team entered this match on a bye (a later-round slot no earlier match feeds). */
export const enteredOnBye = (m: BracketMatch, slot: number) => m.round > 1 && m.rosterIds[slot] !== null && m.sources[slot] === null
