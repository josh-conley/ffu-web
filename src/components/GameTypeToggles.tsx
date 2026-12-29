import { useId } from 'react'
import { GAME_TYPES, type GameType, type GameTypes } from '@/selectors'
import { segButton } from './controls'

const GAME_TYPE_LABELS: Record<GameType, string> = { regular: 'Regular season', postseason: 'Postseason', cup: 'FFU Cup' }

/**
 * Which games a page's stats count: three independent on/off toggles (Stats, Records). The last one
 * on can't be switched off, and says so rather than quietly doing nothing.
 */
export function GameTypeToggles({ types, onToggle }: { types: GameTypes; onToggle: (type: GameType) => void }) {
  const labelId = useId()
  return (
    <div className="flex flex-col gap-1">
      <span id={labelId} className="text-xs font-semibold uppercase tracking-wide text-muted">
        Games
      </span>
      <div role="group" aria-labelledby={labelId} className="flex flex-wrap gap-1">
        {GAME_TYPES.map((type) => {
          const on = types.has(type)
          const last = on && types.size === 1
          return (
            <button
              key={type}
              type="button"
              aria-pressed={on}
              aria-disabled={last || undefined}
              title={last ? 'At least one kind of game stays on' : undefined}
              onClick={() => onToggle(type)}
              className={segButton(on)}
            >
              {GAME_TYPE_LABELS[type]}
            </button>
          )
        })}
      </div>
    </div>
  )
}
