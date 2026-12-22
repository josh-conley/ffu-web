import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { NAV } from '@/components/nav'

const SITE = 'FFU Empire League'

/** The tab title for a path: the page's nav label, or the site alone on the home page. */
export function pageTitle(pathname: string): string {
  const page = NAV.find((n) => n.to !== '/' && pathname.startsWith(n.to))
  return page ? `${page.label} · ${SITE}` : SITE
}

/** Keeps document.title in step with the route. Mounted once, in the Layout. */
export function usePageTitle(): void {
  const { pathname } = useLocation()
  useEffect(() => {
    document.title = pageTitle(pathname)
  }, [pathname])
}
