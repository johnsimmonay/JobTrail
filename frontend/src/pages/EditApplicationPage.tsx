import { Link, useNavigate, useParams } from 'react-router'
import { ApplicationForm } from '../components/ApplicationForm'
import { PageHeader } from '../components/PageHeader'
import { ErrorState, SkeletonRows } from '../components/States'
import { useApplication, useUpdateApplication } from '../hooks/useApplications'
import { applicationToForm } from '../lib/applicationSchema'

export function EditApplicationPage() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const applicationQuery = useApplication(id)
  const updateMutation = useUpdateApplication(id)

  if (applicationQuery.isPending) return <SkeletonRows rows={4} />
  if (applicationQuery.isError) return <ErrorState message={applicationQuery.error.message} />

  const app = applicationQuery.data

  return (
    <div className="max-w-3xl">
      <PageHeader
        eyebrow={<Link to={`/applications/${id}`} className="hover:text-stone-900">← {app.company_name}</Link>}
        title="Edit application"
      />
      <ApplicationForm
        // key makes React build a fresh form if we ever switch to another application.
        key={app.id}
        defaultValues={applicationToForm(app)}
        submitLabel="Save changes"
        serverError={updateMutation.error?.message}
        onCancel={() => navigate(`/applications/${id}`)}
        onSubmit={async (data) => {
          try {
            await updateMutation.mutateAsync(data)
            navigate(`/applications/${id}`)
          } catch {
            // Shown via serverError.
          }
        }}
      />
    </div>
  )
}
