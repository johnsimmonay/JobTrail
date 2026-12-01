import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { APPLICATION_STATUSES, type ApplicationStatus } from '../api/types'
import { Pagination } from '../components/Pagination'
import { PageHeader } from '../components/PageHeader'
import { EmptyState, ErrorState, SkeletonRows } from '../components/States'
import { StatusBadge } from '../components/StatusBadge'
import { buttonClass, inputClass, STATUS_DOT } from '../lib/styles'
import { useApplicationList, useStatusCounts } from '../hooks/useApplications'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { formatShortDate, SOURCE_LABELS, STATUS_LABELS } from '../lib/format'

const PAGE_SIZE = 20

function parseStatus(value: string | null): ApplicationStatus | undefined {
  return APPLICATION_STATUSES.find((status) => status === value)
}

/*
  The list page.
  Filters live in the URL (?status=interview&q=acme&offset=20), not in useState.
  That way a refresh, the back button, or a shared link all keep the same view.
*/
export function ApplicationsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const status = parseStatus(searchParams.get('status'))
  const q = searchParams.get('q') ?? ''
  const offset = Math.max(0, Number(searchParams.get('offset')) || 0)

  // The text box updates on every key press; the URL (and the request) only after a pause.
  const [searchText, setSearchText] = useState(q)
  const debouncedSearch = useDebouncedValue(searchText.trim(), 300)

  // Change some URL params and keep the rest. Any filter change goes back to the first page.
  function updateParams(changes: Record<string, string | undefined>) {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value)
          else next.delete(key)
        }
        return next
      },
      { replace: true },
    )
  }

  useEffect(() => {
    if (debouncedSearch !== q) {
      updateParams({ q: debouncedSearch || undefined, offset: undefined })
    }
    // Only run when the debounced text changes. Adding q/updateParams here would
    // undo "Clear filters" (the old debounced text would be written back).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  const listQuery = useApplicationList({
    status,
    q: q || undefined,
    limit: PAGE_SIZE,
    offset,
  })
  const counts = useStatusCounts(q || undefined)

  const isFiltered = Boolean(status || q)
  const page = listQuery.data

  return (
    <>
      <PageHeader
        title="Applications"
        description={
          counts.all !== undefined ? (
            <>
              <span className="font-mono tabular-nums">{counts.all}</span>{' '}
              {counts.all === 1 ? 'application' : 'applications'}
              {q && <> matching “{q}”</>}
            </>
          ) : (
            ' '
          )
        }
        actions={
          <Link to="/applications/new" className={buttonClass('primary')}>
            Add application
          </Link>
        }
      />

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        {/* Status filter. Each tab is a button so it works with the keyboard. */}
        <div role="group" aria-label="Filter by status" className="-mx-1 flex gap-1 overflow-x-auto pb-1 md:pb-0">
          <FilterTab
            label="All"
            count={counts.all}
            active={!status}
            onClick={() => updateParams({ status: undefined, offset: undefined })}
          />
          {APPLICATION_STATUSES.map((value) => (
            <FilterTab
              key={value}
              label={STATUS_LABELS[value]}
              dotClass={STATUS_DOT[value]}
              count={counts[value]}
              active={status === value}
              onClick={() => updateParams({ status: value, offset: undefined })}
            />
          ))}
        </div>

        <div className="md:w-72">
          <label htmlFor="search" className="sr-only">
            Search company or job title
          </label>
          <input
            id="search"
            type="search"
            placeholder="Search company or title"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <section className="overflow-hidden rounded-lg border border-stone-200 bg-white">
        {listQuery.isPending ? (
          <SkeletonRows />
        ) : listQuery.isError ? (
          <div className="p-4">
            <ErrorState message={listQuery.error.message} onRetry={() => listQuery.refetch()} />
          </div>
        ) : page && page.items.length === 0 ? (
          <div className="p-4">
            {isFiltered ? (
              <EmptyState title="No matches" action={
                <button
                  type="button"
                  className={buttonClass('secondary')}
                  onClick={() => {
                    setSearchText('')
                    updateParams({ status: undefined, q: undefined, offset: undefined })
                  }}
                >
                  Clear filters
                </button>
              }>
                Nothing fits these filters. Try another status or search term.
              </EmptyState>
            ) : (
              <EmptyState
                title="No applications yet"
                action={
                  <Link to="/applications/new" className={buttonClass('primary')}>
                    Add your first application
                  </Link>
                }
              >
                Every job you apply for goes here, so you can see where each one stands.
              </EmptyState>
            )}
          </div>
        ) : page ? (
          // Fade the table slightly while a new page/filter loads in the background.
          <table className={`w-full text-left text-sm transition-opacity ${listQuery.isPlaceholderData ? 'opacity-60' : ''}`}>
            <thead className="border-b border-stone-200 text-xs font-medium tracking-wide text-stone-500 uppercase">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Company</th>
                <th scope="col" className="hidden px-4 py-3 font-medium sm:table-cell">Role</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="hidden px-4 py-3 font-medium md:table-cell">Source</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Applied</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {page.items.map((app) => (
                <tr
                  key={app.id}
                  onClick={() => navigate(`/applications/${app.id}`)}
                  className="cursor-pointer transition-colors duration-150 hover:bg-stone-50"
                >
                  <td className="px-4 py-3.5">
                    {/* A real link, so keyboard and screen reader users can open the row too. */}
                    <Link
                      to={`/applications/${app.id}`}
                      className="font-medium text-stone-900"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {app.company_name}
                    </Link>
                    {/* On phones the Role column is hidden, so show it under the company. */}
                    <div className="mt-0.5 text-stone-500 sm:hidden">{app.job_title}</div>
                  </td>
                  <td className="hidden px-4 py-3.5 text-stone-700 sm:table-cell">{app.job_title}</td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <StatusBadge status={app.status} />
                  </td>
                  <td className="hidden px-4 py-3.5 text-stone-500 md:table-cell">
                    {app.source ? SOURCE_LABELS[app.source] : '—'}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-[13px] whitespace-nowrap text-stone-500 tabular-nums">
                    {formatShortDate(app.applied_date)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </section>

      {page && (
        <Pagination
          offset={page.offset}
          limit={page.limit}
          total={page.total}
          onPageChange={(newOffset) => updateParams({ offset: newOffset ? String(newOffset) : undefined })}
        />
      )}
    </>
  )
}

function FilterTab({ label, count, active, onClick, dotClass }: {
  label: string
  count: number | undefined
  active: boolean
  onClick: () => void
  dotClass?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex shrink-0 items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors duration-150 ${
        active ? 'bg-stone-900 text-stone-50' : 'text-stone-600 hover:bg-stone-200/60 hover:text-stone-900'
      }`}
    >
      {dotClass && <span aria-hidden="true" className={`size-1.5 rounded-full ${dotClass}`} />}
      {label}
      {count !== undefined && (
        <span className={`font-mono text-xs tabular-nums ${active ? 'text-stone-300' : 'text-stone-400'}`}>
          {count}
        </span>
      )}
    </button>
  )
}
