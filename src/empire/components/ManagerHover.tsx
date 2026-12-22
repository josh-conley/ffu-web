import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { useHoverCard } from '@/empire/hooks/useHoverCard'
import { ManagerCard } from './ManagerCard'
import { empirePath } from '@/empire/paths'

const CARD_WIDTH = 288
const MARGIN = 8

/** Below the trigger, or above it when there's no room below; kept inside the viewport sideways. */
function placement(anchor: DOMRect) {
  const left = Math.max(MARGIN, Math.min(anchor.left, window.innerWidth - CARD_WIDTH - MARGIN))
  const roomBelow = window.innerHeight - anchor.bottom
  return roomBelow > 280 ? { left, top: anchor.bottom + 6 } : { left, bottom: window.innerHeight - anchor.top + 6 }
}

/**
 * A manager's name or username that links to their page and, on hover or keyboard focus, shows a
 * card about them. The card is portalled to <body> with fixed placement, so a scrolling table
 * can't clip it. It's a description (role tooltip), not a menu: nothing in it takes focus; the
 * trigger itself is the link to the full history.
 */
export function ManagerHover({ managerId, children, className = '' }: { managerId: string; children: ReactNode; className?: string }) {
  const { ref, anchor, cardId, triggerProps, cardProps } = useHoverCard<HTMLAnchorElement>()
  return (
    <>
      <Link ref={ref} to={empirePath(`/members/${managerId}`)} className={`underline decoration-dotted underline-offset-2 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${className}`} {...triggerProps}>
        {children}
      </Link>
      {anchor &&
        createPortal(
          <div
            id={cardId}
            role="tooltip"
            {...cardProps}
            style={{ position: 'fixed', width: CARD_WIDTH, ...placement(anchor) }}
            className="z-50 border border-border bg-surface p-3 text-left text-sm font-normal normal-case tracking-normal text-text shadow-xl"
          >
            <ManagerCard managerId={managerId} />
          </div>,
          document.body,
        )}
    </>
  )
}
