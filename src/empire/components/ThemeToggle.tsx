import { useState } from 'react'
import { FaMoon, FaSun } from 'react-icons/fa'

/** Light/dark, remembered per browser (index.html applies it before first paint). */
export function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))

  function toggle() {
    const next = !dark
    document.documentElement.classList.toggle('dark', next)
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light')
    } catch {
      // Private mode: the choice just isn't remembered.
    }
    setDark(next)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="flex size-11 items-center justify-center text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 md:size-9"
    >
      {dark ? <FaSun aria-hidden /> : <FaMoon aria-hidden />}
    </button>
  )
}
