import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { APPLICATION_STATUSES, JOB_PLATFORMS } from '../api/types'
import {
  applicationSchema,
  type ApplicationFormOutput,
  type ApplicationFormValues,
} from '../lib/applicationSchema'
import { SOURCE_LABELS, STATUS_LABELS } from '../lib/format'
import { inputClass } from '../lib/styles'
import { Alert, Button, Field } from './ui'

interface ApplicationFormProps {
  defaultValues: ApplicationFormValues
  submitLabel: string
  /** Called with validated, API-ready data. Throw to show an error on the form. */
  onSubmit: (data: ApplicationFormOutput) => Promise<void>
  onCancel: () => void
  /** An error message from the API, shown above the fields. */
  serverError?: string
}

/*
  One form used by both "Add application" and "Edit application".
  The page decides what happens on submit (POST or PATCH); this component only
  collects and validates the fields.
*/
export function ApplicationForm({
  defaultValues,
  submitLabel,
  onSubmit,
  onCancel,
  serverError,
}: ApplicationFormProps) {
  // Three generics: what the fields hold, a context type we don't use, and
  // what we get after the Zod transform (nulls instead of empty strings).
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ApplicationFormValues, unknown, ApplicationFormOutput>({
    resolver: zodResolver(applicationSchema),
    defaultValues,
  })

  // Shared props that connect each input to its error message.
  function a11y(name: keyof ApplicationFormValues) {
    return {
      id: name,
      'aria-invalid': errors[name] ? true : undefined,
      'aria-describedby': errors[name] ? `${name}-error` : undefined,
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-8">
      {serverError && <Alert>{serverError}</Alert>}

      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="sr-only">The job</legend>
        <Field label="Company" htmlFor="company_name" error={errors.company_name?.message}>
          <input {...a11y('company_name')} className={inputClass} autoComplete="off" {...register('company_name')} />
        </Field>
        <Field label="Job title" htmlFor="job_title" error={errors.job_title?.message}>
          <input {...a11y('job_title')} className={inputClass} autoComplete="off" {...register('job_title')} />
        </Field>
        <Field label="Location" htmlFor="location" error={errors.location?.message} hint="Optional. City, or “Remote”.">
          <input {...a11y('location')} className={inputClass} {...register('location')} />
        </Field>
        <Field label="Job posting link" htmlFor="job_url" error={errors.job_url?.message} hint="Optional.">
          <input {...a11y('job_url')} type="url" placeholder="https://" className={inputClass} {...register('job_url')} />
        </Field>
      </fieldset>

      <fieldset className="grid gap-5 border-t border-stone-200 pt-8 sm:grid-cols-3">
        <legend className="sr-only">Progress</legend>
        <Field label="Status" htmlFor="status" error={errors.status?.message}>
          <select {...a11y('status')} className={inputClass} {...register('status')}>
            {APPLICATION_STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Date applied" htmlFor="applied_date" error={errors.applied_date?.message}>
          <input {...a11y('applied_date')} type="date" className={inputClass} {...register('applied_date')} />
        </Field>
        <Field label="Found on" htmlFor="source" error={errors.source?.message}>
          <select {...a11y('source')} className={inputClass} {...register('source')}>
            <option value="">Not set</option>
            {JOB_PLATFORMS.map((source) => (
              <option key={source} value={source}>
                {SOURCE_LABELS[source]}
              </option>
            ))}
          </select>
        </Field>
      </fieldset>

      <div className="border-t border-stone-200 pt-8">
        <Field label="Notes" htmlFor="notes" error={errors.notes?.message} hint="Recruiter names, salary range, next steps.">
          <textarea {...a11y('notes')} rows={5} className={`${inputClass} resize-y`} {...register('notes')} />
        </Field>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-stone-200 pt-6 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : submitLabel}
        </Button>
      </div>
    </form>
  )
}
