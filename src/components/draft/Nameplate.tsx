import type { ReactNode } from 'react'
import { posBar, posTint } from '../positions'

/** Spotlight state: the chosen team's picks lift, the rest dim; nothing is chosen at first. */
function stateClass(selected: boolean, dimmed: boolean): string {
  if (selected) return 'relative z-10 shadow-md ring-1 ring-accent'
  if (dimmed) return 'opacity-30'
  return 'hover:ring-1 hover:ring-muted/40'
}

export interface NameplateProps {
  /** The chyron's left label: the pick ("1.04"), or the round where the pick order isn't known. */
  tag: string
  position: string
  /** The name on the plate, shortened to fit. */
  name: string
  /** The full description, for the tooltip. */
  title: string
  /** The footer's two ends: the overall number (left) and the NFL team (right). */
  footer: [ReactNode, ReactNode]
  /** A last line of its own (who made a traded pick). Blank otherwise, so every plate is one height. */
  note?: ReactNode
  /**
   * A long name with nothing else to show (a second-chance pick: "2026 1.01 / Austin-SBK"): it wraps
   * over the space the footer and note would take, up to four lines, instead of being cut to one.
   */
  wrap?: boolean
  selected: boolean
  dimmed: boolean
  onClick: () => void
}

/**
 * A draft selection as a broadcast nameplate (as in ffu-web): tinted its position's color, a chyron
 * with the pick and position, the name, a footer, and a note line. Laid out for a phone first: each
 * line holds at most two short things, so at a phone board's ~78px nothing is squeezed out (the
 * overall number used to share the footer with the NFL team and a traded pick's maker). Every
 * draft board's cells are this, so the boards can't drift apart. A click spotlights the team.
 */
export function Nameplate({ tag, position, name, title, footer, note, wrap = false, selected, dimmed, onClick }: NameplateProps) {
  const [left, right] = footer
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      title={title}
      className={`relative flex w-full flex-col overflow-hidden text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${posTint(position)} ${stateClass(selected, dimmed)}`}
    >
      <span className={`flex items-center justify-between gap-1 px-1.5 py-0.5 ${posBar(position)}`}>
        <span className="font-mono text-[10px] font-bold tabular-nums">{tag}</span>
        <span className="text-[10px] font-extrabold uppercase tracking-wide">{position}</span>
      </span>
      {/* A fixed-height body, so a wrapped plate and a lined one are the same size. It must hold its
          lines whole: three lines (15 + 14 + 14px), two 2px gaps and 8px of padding make 55px. A body
          shorter than that squeezed each line and clipped its descenders (Aiyuk read "Aivuk"). */}
      <span className="flex h-14 flex-col gap-0.5 px-1.5 py-1 *:shrink-0 sm:px-2">
        {wrap ? (
          <span className="line-clamp-4 break-words text-[10px] font-bold leading-tight tracking-tight">{name}</span>
        ) : (
          <>
            <span className="truncate text-xs font-bold leading-tight tracking-tight">{name}</span>
            <span className="flex min-h-3.5 items-center justify-between gap-1 font-mono text-[10px] uppercase tracking-wide text-muted">
              <span className="tabular-nums">{left}</span>
              <span>{right}</span>
            </span>
            <span className="min-h-3.5 truncate text-[10px] leading-tight">{note ?? '\u00a0'}</span>
          </>
        )}
      </span>
    </button>
  )
}
