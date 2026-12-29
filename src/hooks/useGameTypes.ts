import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { formatGameTypes, parseGameTypes, toggleGameType, type GameType, type GameTypes } from '@/selectors'
import { useUpdateUrlParams } from './useUrlState'

/**
 * The game types a page's stats count, kept in the URL (`?games=regular,cup`) so a view can be
 * shared. No param is the default, the regular season alone (see selectors/gameTypes).
 */
export function useGameTypes(): { types: GameTypes; toggle: (type: GameType) => void; isDefault: boolean; reset: () => void } {
  const [params] = useSearchParams()
  const raw = params.get('games')
  const types = useMemo(() => parseGameTypes(raw), [raw])
  const update = useUpdateUrlParams()
  const toggle = useCallback((type: GameType) => update({ games: formatGameTypes(toggleGameType(types, type)) }), [types, update])
  const reset = useCallback(() => update({ games: null }), [update])
  return { types, toggle, isDefault: formatGameTypes(types) === null, reset }
}
