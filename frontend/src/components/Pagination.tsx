import { Button } from './ui'

interface PaginationProps {
  offset: number
  limit: number
  total: number
  onPageChange: (newOffset: number) => void
}

/*
  Offset pagination, matching the API: page 1 is offset 0, page 2 is offset `limit`, ...
  We show "21–40 of 57" instead of page numbers because it tells the user more.
*/
export function Pagination({ offset, limit, total, onPageChange }: PaginationProps) {
  if (total <= limit) return null

  const first = offset + 1
  const last = Math.min(offset + limit, total)
  const hasPrevious = offset > 0
  const hasNext = offset + limit < total

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-4 pt-4">
      <p className="text-sm text-stone-500">
        <span className="font-mono tabular-nums text-stone-900">
          {first}–{last}
        </span>{' '}
        of <span className="font-mono tabular-nums text-stone-900">{total}</span>
      </p>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          disabled={!hasPrevious}
          onClick={() => onPageChange(Math.max(0, offset - limit))}
        >
          Previous
        </Button>
        <Button variant="secondary" disabled={!hasNext} onClick={() => onPageChange(offset + limit)}>
          Next
        </Button>
      </div>
    </nav>
  )
}
