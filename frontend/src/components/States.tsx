import type { ReactNode } from 'react'

/*
  Every screen that loads data has the same four states:
  loading, error, empty, and "here is the data".
  These components cover the first three so pages stay short.
*/

export function EmptyState({ title, children, action }: {
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="rounded-lg border border-dashed border-stone-300 px-6 py-14 text-center">
      <h2 className="font-medium text-stone-900">{title}</h2>
      {children && <p className="mx-auto mt-1 max-w-sm text-sm text-stone-500">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-6 py-10 text-center">
      <h2 className="font-medium text-rose-900">Couldn't load this</h2>
      <p className="mt-1 text-sm text-rose-800">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 text-sm font-medium text-rose-900 underline underline-offset-4"
        >
          Try again
        </button>
      )}
    </div>
  )
}

/** Grey placeholder bars shaped like the content that is coming. */
export function SkeletonRows({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading" className="divide-y divide-stone-200">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-6 px-4 py-4">
          <div className="h-3.5 w-40 animate-pulse rounded bg-stone-200" />
          <div className="hidden h-3.5 w-56 animate-pulse rounded bg-stone-200 sm:block" />
          <div className="ml-auto h-3.5 w-20 animate-pulse rounded bg-stone-200" />
        </div>
      ))}
    </div>
  )
}
