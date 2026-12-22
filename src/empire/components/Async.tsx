import type { ReactNode } from 'react'
import type { AsyncState } from '@/empire/hooks/useAsyncData'
import { ErrorMessage } from './ErrorMessage'
import { LoadingSpinner } from './LoadingSpinner'

/** The one loading/error treatment: a spinner, the error, or the content once the data is in. */
export function Async<T>({ state, children }: { state: AsyncState<T>; children: (data: T) => ReactNode }) {
  if (state.error) return <ErrorMessage error={state.error} />
  if (state.data === undefined) return <LoadingSpinner />
  return <>{children(state.data)}</>
}
