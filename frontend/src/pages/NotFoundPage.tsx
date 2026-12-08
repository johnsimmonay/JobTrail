import { Link } from 'react-router'
import { EmptyState } from '../components/States'
import { buttonClass } from '../lib/styles'

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20">
      <EmptyState
        title="Page not found"
        action={<Link to="/applications" className={buttonClass('secondary')}>Go to applications</Link>}
      >
        There's nothing at this address.
      </EmptyState>
    </div>
  )
}
