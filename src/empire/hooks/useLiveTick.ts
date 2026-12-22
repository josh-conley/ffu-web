import { useEffect, useState } from 'react'

const INTERVAL_MS = 60_000

/**
 * A counter that ticks once a minute while `enabled` and the tab is visible, to re-read a week
 * being scored. Hidden tabs don't poll; coming back to one ticks at once, so the scores shown are
 * never more than a minute old while someone is looking.
 */
export function useLiveTick(enabled: boolean): number {
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!enabled) return
    const bump = () => document.visibilityState === 'visible' && setTick((t) => t + 1)
    const timer = setInterval(bump, INTERVAL_MS)
    document.addEventListener('visibilitychange', bump)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', bump)
    }
  }, [enabled])

  return tick
}
