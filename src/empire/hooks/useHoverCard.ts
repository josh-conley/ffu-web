import { useCallback, useEffect, useId, useRef, useState, type FocusEvent, type MouseEvent } from 'react'

/** Long enough to move the pointer from the trigger onto the card without it closing. */
const CLOSE_DELAY_MS = 150

/**
 * Open/close state for a hover card: opens on pointer hover or keyboard focus of the trigger,
 * stays open while the pointer is on the card, closes on leaving, blur, Escape or a scroll (a fixed
 * card would otherwise drift from its trigger). `anchor` is the trigger's box when open.
 */
export function useHoverCard<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const id = useId()
  const [anchor, setAnchor] = useState<DOMRect | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const keep = useCallback(() => clearTimeout(timer.current), [])
  const open = useCallback((e: MouseEvent | FocusEvent) => {
    clearTimeout(timer.current)
    setAnchor((e.currentTarget as HTMLElement).getBoundingClientRect())
  }, [])
  const close = useCallback(() => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setAnchor(null), CLOSE_DELAY_MS)
  }, [])

  useEffect(() => {
    if (!anchor) return
    const shut = () => setAnchor(null)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && shut()
    window.addEventListener('scroll', shut, true)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('scroll', shut, true)
      window.removeEventListener('keydown', onKey)
    }
  }, [anchor])

  useEffect(() => () => clearTimeout(timer.current), [])

  return {
    ref,
    anchor,
    cardId: id,
    triggerProps: { onMouseEnter: open, onMouseLeave: close, onFocus: open, onBlur: close, 'aria-describedby': anchor ? id : undefined },
    cardProps: { onMouseEnter: keep, onMouseLeave: close },
  }
}
