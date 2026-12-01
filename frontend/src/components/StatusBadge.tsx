import type { ApplicationStatus } from '../api/types'
import { STATUS_LABELS } from '../lib/format'
import { STATUS_DOT } from '../lib/styles'

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-stone-700">
      <span aria-hidden="true" className={`size-2 rounded-full ${STATUS_DOT[status]}`} />
      {STATUS_LABELS[status]}
    </span>
  )
}
