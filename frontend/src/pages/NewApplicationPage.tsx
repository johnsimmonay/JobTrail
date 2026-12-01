import { Link, useNavigate } from 'react-router'
import { ApplicationForm } from '../components/ApplicationForm'
import { PageHeader } from '../components/PageHeader'
import { useCreateApplication } from '../hooks/useApplications'
import { emptyApplicationForm } from '../lib/applicationSchema'

export function NewApplicationPage() {
  const navigate = useNavigate()
  const createMutation = useCreateApplication()

  return (
    <div className="max-w-3xl">
      <PageHeader
        eyebrow={<Link to="/applications" className="hover:text-stone-900">← Applications</Link>}
        title="Add application"
      />
      <ApplicationForm
        defaultValues={emptyApplicationForm()}
        submitLabel="Save application"
        serverError={createMutation.error?.message}
        onCancel={() => navigate('/applications')}
        onSubmit={async (data) => {
          // mutateAsync returns a promise, so the form's isSubmitting stays true until it ends.
          // If it fails, the error shows through createMutation.error above.
          try {
            const created = await createMutation.mutateAsync(data)
            navigate(`/applications/${created.id}`)
          } catch {
            // Already shown via serverError.
          }
        }}
      />
    </div>
  )
}
