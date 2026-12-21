import { ordinal, recordLabel, yearRuns, yearSpan } from './format'

describe('format', () => {
  it('writes ordinals', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 101].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '101st'])
  })

  it('writes records with ties only when there are any', () => {
    expect(recordLabel({ wins: 7, losses: 6, ties: 0 })).toBe('7-6')
    expect(recordLabel({ wins: 18, losses: 9, ties: 1 })).toBe('18-9-1')
  })

  it('writes year runs with their gaps', () => {
    expect(yearSpan('2019', '2019')).toBe('2019')
    expect(yearSpan('2021', '2025')).toBe('2021–25')
    expect(yearRuns(['2024', '2019', '2023', '2025', '2026'])).toBe('2019, 2023–26')
    expect(yearRuns(['2020'])).toBe('2020')
  })
})
