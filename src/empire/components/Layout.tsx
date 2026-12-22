import { useRef, type MouseEvent } from 'react'
import { Outlet } from 'react-router-dom'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useRouteFocus } from '@/hooks/useRouteFocus'
import { Header } from './Header'

/** App shell: skip link, header, and the routed page. Owns the tab title and focus on navigation. */
export function Layout() {
  const mainRef = useRef<HTMLElement>(null)
  usePageTitle()
  useRouteFocus(mainRef)

  const skip = (e: MouseEvent) => {
    e.preventDefault()
    mainRef.current?.focus()
  }

  return (
    <div className="min-h-screen bg-bg text-text">
      <a
        href="#main"
        onClick={skip}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:bg-accent focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:uppercase focus:text-accent-fg"
      >
        Skip to content
      </a>
      <Header />
      <main id="main" ref={mainRef} tabIndex={-1} className="mx-auto max-w-5xl px-4 py-8 focus:outline-none">
        <Outlet />
      </main>
    </div>
  )
}
