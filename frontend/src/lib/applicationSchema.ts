/*
  Form validation for creating and editing an application, using Zod.

  The rules mirror the backend (ApplicationCreate in app/schemas.py) so the user
  sees mistakes instantly, before a request is sent. The backend still validates
  everything again: never trust the browser.

  A form gives us strings for every field. The schema also *transforms* them into
  the shape the API wants, e.g. an empty "Location" box becomes null.
*/
import { z } from 'zod'
import { APPLICATION_STATUSES, JOB_PLATFORMS } from '../api/types'
import type { Application, ApplicationCreate } from '../api/types'
import { todayIso } from './format'

/** Trim the text; an empty box means "no value", which the API wants as null. */
const optionalText = z
  .string()
  .trim()
  .transform((value) => (value === '' ? null : value))

export const applicationSchema = z.object({
  company_name: z
    .string()
    .trim()
    .min(1, 'Company is required')
    .max(100, 'Keep it under 100 characters'),
  job_title: z
    .string()
    .trim()
    .min(1, 'Job title is required')
    .max(100, 'Keep it under 100 characters'),
  applied_date: z.iso.date('Pick a date'),
  status: z.enum(APPLICATION_STATUSES),
  // The <select> uses "" for "not set".
  source: z
    .union([z.enum(JOB_PLATFORMS), z.literal('')])
    .transform((value) => (value === '' ? null : value)),
  job_url: z
    .string()
    .trim()
    .refine((value) => value === '' || z.url({ protocol: /^https?$/ }).safeParse(value).success, {
      message: 'Enter a full link starting with http:// or https://',
    })
    .transform((value) => (value === '' ? null : value)),
  location: optionalText,
  notes: optionalText,
})

/** What the form fields hold (all strings). */
export type ApplicationFormValues = z.input<typeof applicationSchema>
/** What we get after validation: ready to send to the API. */
export type ApplicationFormOutput = z.output<typeof applicationSchema>

// Compile-time check: if the schema output ever drifts from the API type,
// this line stops compiling.
const _typeCheck: ApplicationCreate = {} as ApplicationFormOutput
void _typeCheck

/** Starting values for the "new application" form. */
export function emptyApplicationForm(): ApplicationFormValues {
  return {
    company_name: '',
    job_title: '',
    applied_date: todayIso(),
    status: 'applied',
    source: '',
    job_url: '',
    location: '',
    notes: '',
  }
}

/** Starting values for the "edit" form: API nulls become empty strings. */
export function applicationToForm(app: Application): ApplicationFormValues {
  return {
    company_name: app.company_name,
    job_title: app.job_title,
    applied_date: app.applied_date,
    status: app.status,
    source: app.source ?? '',
    job_url: app.job_url ?? '',
    location: app.location ?? '',
    notes: app.notes ?? '',
  }
}
