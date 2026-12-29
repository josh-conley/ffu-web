import { describe, expect, it } from 'vitest'
import { countsForPlayoffRecord, formatGameTypes, gameTypeOf, parseGameTypes, postseasonPart, REGULAR_SEASON, toggleGameType } from './gameTypes'
import type { Game } from '@/data'

const game = (isPlayoff: boolean, bracket?: Game['bracket'], round?: string) => ({ isPlayoff, bracket, round })

describe('game types', () => {
  it('splits regular season from postseason on isPlayoff', () => {
    expect(gameTypeOf(game(false))).toBe('regular')
    expect(gameTypeOf(game(true, 'consolation', 'Last Place'))).toBe('postseason')
  })

  it('names the part of the postseason each round belongs to', () => {
    expect(postseasonPart(game(false))).toBeNull()
    expect(postseasonPart(game(true, 'championship', 'Quarterfinal'))).toBe('playoffs')
    expect(postseasonPart(game(true, 'championship', 'Championship Semifinal'))).toBe('playoffs')
    expect(postseasonPart(game(true, 'championship', 'Championship'))).toBe('playoffs')
    expect(postseasonPart(game(true, 'placement', '3rd Place'))).toBe('placement')
    expect(postseasonPart(game(true, 'placement', '9th Place'))).toBe('placement')
    expect(postseasonPart(game(true, 'consolation', 'Toilet Bowl Semifinal'))).toBe('toiletBowl')
    expect(postseasonPart(game(true, 'consolation', 'Last Place'))).toBe('toiletBowl')
  })

  it("reads a placement game by its round, even when it's filed under the championship bracket (ESPN 2018–20)", () => {
    expect(postseasonPart(game(true, 'championship', '5th Place'))).toBe('placement')
  })

  it('counts the playoffs and the 3rd/5th Place games in a playoff record, nothing else', () => {
    const counted = [
      game(true, 'championship', 'Quarterfinal'),
      game(true, 'championship', 'Semifinal'),
      game(true, 'championship', 'Championship'),
      game(true, 'placement', '3rd Place'),
      game(true, 'placement', '5th Place'),
      game(true, 'championship', '5th Place'),
    ]
    const not = [game(false), game(true, 'placement', '7th Place'), game(true, 'placement', '9th Place'), game(true, 'consolation', 'Toilet Bowl Quarterfinal'), game(true, 'consolation', 'Last Place')]
    expect(counted.every(countsForPlayoffRecord)).toBe(true)
    expect(not.some(countsForPlayoffRecord)).toBe(false)
  })

  it('reads and writes the toggles in the URL, the default being no param', () => {
    expect([...parseGameTypes(null)]).toEqual(['regular'])
    expect([...parseGameTypes('cup,postseason')].sort()).toEqual(['cup', 'postseason'])
    expect([...parseGameTypes('nonsense')]).toEqual(['regular'])
    expect(formatGameTypes(REGULAR_SEASON)).toBeNull()
    expect(formatGameTypes(new Set(['cup', 'regular']))).toBe('regular,cup')
  })

  it("switches a type on and off, but won't switch the last one off", () => {
    expect([...toggleGameType(REGULAR_SEASON, 'cup')].sort()).toEqual(['cup', 'regular'])
    expect([...toggleGameType(new Set(['regular', 'cup']), 'regular')]).toEqual(['cup'])
    expect(toggleGameType(REGULAR_SEASON, 'regular')).toBe(REGULAR_SEASON)
  })
})
