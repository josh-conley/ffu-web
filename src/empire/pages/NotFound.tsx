import { Link } from 'react-router-dom'
import { H1, LINK } from '@/empire/components/controls'
import { EMPIRE_ROOT } from '@/empire/paths'

export function NotFound() {
  return (
    <div className="space-y-4">
      <h1 className={H1}>Page not found</h1>
      <p className="text-muted">
        Nothing lives here. <Link className={LINK} to={EMPIRE_ROOT}>Back to the Empire home page</Link>
      </p>
    </div>
  )
}
