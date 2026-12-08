import { useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError } from '../api/client'
import { APPLICATION_STATUSES } from '../api/types'
import { PageHeader } from '../components/PageHeader'
import { ReminderForm } from '../components/ReminderForm'
import { EmptyState, ErrorState, SkeletonRows } from '../components/States'
import { buttonClass, STATUS_DOT } from '../lib/styles'
import { Alert, Button } from '../components/ui'
import {
  applicationKeys,
  useApplication,
  useDeleteApplication,
  useUpdateApplication,
} from '../hooks/useApplications'
import { formatDate, formatDateTime, hostname, SOURCE_LABELS, STATUS_LABELS } from '../lib/format'

export function ApplicationDetailPage() {
  // URL params are always strings: "/applications/12" gives { id: "12" }.
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const applicationQuery = useApplication(id)
  const updateMutation = useUpdateApplication(id)
  const deleteMutation = useDeleteApplication()
  // Deleting takes two clicks, so a slip of the mouse can't remove anything.
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  if (applicationQuery.isPending) {
    return <SkeletonRows rows={4} />
  }

  if (applicationQuery.isError) {
    // The API answers 404 both for "doesn't exist" and "belongs to someone else".
    if (applicationQuery.error instanceof ApiError && applicationQuery.error.status === 404) {
      return (
        <EmptyState
          title="Application not found"
          action={<Link to="/applications" className={buttonClass('secondary')}>Back to applications</Link>}
        >
          It may have been deleted.
        </EmptyState>
      )
    }
    return <ErrorState message={applicationQuery.error.message} onRetry={() => applicationQuery.refetch()} />
  }

  const app = applicationQuery.data

  async function handleDelete() {
    await deleteMutation.mutateAsync(id)
    navigate('/applications', { replace: true })
    // Only now, with the page leaving, drop the deleted application from the cache.
    queryClient.removeQueries({ queryKey: applicationKeys.detail(id) })
  }

  return (
    <>
      <PageHeader
        eyebrow={<Link to="/applications" className="hover:text-stone-900">← Applications</Link>}
        title={app.company_name}
        description={app.job_title}
        actions={
          <Link to={`/applications/${id}/edit`} className={buttonClass('secondary')}>
            Edit
          </Link>
        }
      />

      <div className="grid gap-10 lg:grid-cols-3">
        <div className="space-y-10 lg:col-span-2">
          {/* Quick status change: one click sends PATCH {"status": "..."} */}
          <section aria-labelledby="status-heading">
            <h2 id="status-heading" className="mb-3 text-sm font-medium text-stone-500">
              Status
            </h2>
            <div className="inline-flex flex-wrap rounded-lg border border-stone-200 bg-white p-1">
              {APPLICATION_STATUSES.map((status) => {
                const active = app.status === status
                return (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={active}
                    disabled={updateMutation.isPending}
                    onClick={() => !active && updateMutation.mutate({ status })}
                    className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors duration-150 disabled:cursor-wait ${
                      active ? 'bg-stone-900 text-stone-50' : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                    }`}
                  >
                    <span aria-hidden="true" className={`size-2 rounded-full ${STATUS_DOT[status]}`} />
                    {STATUS_LABELS[status]}
                  </button>
                )
              })}
            </div>
            {updateMutation.isError && (
              <div className="mt-3">
                <Alert>{updateMutation.error.message}</Alert>
              </div>
            )}
          </section>

          <section aria-labelledby="details-heading">
            <h2 id="details-heading" className="mb-3 text-sm font-medium text-stone-500">
              Details
            </h2>
            <dl className="divide-y divide-stone-200 border-y border-stone-200">
              <DetailRow label="Applied">
                {formatDate(app.applied_date)}
              </DetailRow>
              <DetailRow label="Found on">{app.source ? SOURCE_LABELS[app.source] : <Muted />}</DetailRow>
              <DetailRow label="Location">{app.location ?? <Muted />}</DetailRow>
              <DetailRow label="Posting">
                {app.job_url ? (
                  // rel="noopener noreferrer" stops the new tab from controlling this one.
                  <a
                    href={app.job_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-stone-900 underline decoration-stone-300 underline-offset-4 hover:decoration-stone-900"
                  >
                    {hostname(app.job_url)} ↗
                  </a>
                ) : (
                  <Muted />
                )}
              </DetailRow>
              <DetailRow label="Added">
                <span className="text-stone-500">{formatDateTime(app.created_at)}</span>
              </DetailRow>
            </dl>
          </section>

          <section aria-labelledby="notes-heading">
            <h2 id="notes-heading" className="mb-3 text-sm font-medium text-stone-500">
              Notes
            </h2>
            {app.notes ? (
              // whitespace-pre-wrap keeps the line breaks the user typed.
              <p className="max-w-prose whitespace-pre-wrap text-stone-800">{app.notes}</p>
            ) : (
              <p className="text-stone-400">No notes yet.</p>
            )}
          </section>
        </div>

        <aside className="space-y-8 lg:border-l lg:border-stone-200 lg:pl-8">
          <section aria-labelledby="reminder-heading">
            <h2 id="reminder-heading" className="mb-3 text-sm font-medium text-stone-500">
              Follow-up
            </h2>
            <ReminderForm applicationId={id} />
          </section>

          <section aria-labelledby="danger-heading" className="border-t border-stone-200 pt-8">
            <h2 id="danger-heading" className="mb-3 text-sm font-medium text-stone-500">
              Delete
            </h2>
            {confirmingDelete ? (
              <div className="space-y-3">
                <p className="text-sm text-stone-700">This can't be undone.</p>
                <div className="flex gap-2">
                  <Button variant="danger" onClick={handleDelete} disabled={deleteMutation.isPending}>
                    {deleteMutation.isPending ? 'Deleting…' : 'Delete for good'}
                  </Button>
                  <Button variant="ghost" onClick={() => setConfirmingDelete(false)}>
                    Keep it
                  </Button>
                </div>
                {deleteMutation.isError && <Alert>{deleteMutation.error.message}</Alert>}
              </div>
            ) : (
              <Button variant="secondary" onClick={() => setConfirmingDelete(true)}>
                Delete application
              </Button>
            )}
          </section>
        </aside>
      </div>
    </>
  )
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-4 py-3 text-sm">
      <dt className="text-stone-500">{label}</dt>
      <dd className="col-span-2 text-stone-900">{children}</dd>
    </div>
  )
}

function Muted() {
  return <span className="text-stone-400">—</span>
}
