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
  /** The footer: left (NFL team), middle (e.g. a traded pick's maker), right (overall number). */
  footer: [ReactNode, ReactNode, ReactNode]
  selected: boolean
  dimmed: boolean
  onClick: () => void
}

/**
 * A draft selection as a broadcast nameplate (as in ffu-web): tinted its position's color, a chyron
 * with the pick and position over the name, and a three-part footer. Every draft board's cells are
 * this, so the boards can't drift apart. A click spotlights the team that made it.
 */
export function Nameplate({ tag, position, name, title, footer, selected, dimmed, onClick }: NameplateProps) {
  const [left, middle, right] = footer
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
      <span className="flex flex-col gap-0.5 px-2 py-1.5">
        <span className="truncate text-xs font-bold leading-tight tracking-tight">{name}</span>
        <span className="grid min-h-3.5 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1 font-mono text-[9px] uppercase tracking-wide text-muted sm:text-[10px]">
          <span>{left}</span>
          {middle ?? <span aria-hidden />}
          <span className="tabular-nums">{right}</span>
        </span>
      </span>
    </button>
  )
}
