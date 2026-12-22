import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { NAV_LINKS } from '@/components/nav'
import { useNavHref } from './useNavHref'

const link = (to: string) => NAV_LINKS.find((l) => l.to === to)!

function hrefsAt(path: string) {
  const wrapper = ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>
  return renderHook(() => useNavHref(), { wrapper }).result.current
}

describe('useNavHref', () => {
  it('carries the season between FFU pages, but never into the Empire section', () => {
    const href = hrefsAt('/standings?year=2021&tier=MASTERS')
    expect(href(link('/matchups'))).toBe('/matchups?year=2021&tier=MASTERS')
    expect(href(link('/empire/matchups'))).toBe('/empire/matchups')
  })

  it("carries Empire's season between Empire pages, but never back out to FFU's", () => {
    const href = hrefsAt('/empire/standings?year=2024')
    expect(href(link('/empire/drafts'))).toBe('/empire/drafts?year=2024')
    expect(href(link('/matchups'))).toBe('/matchups')
  })
})
