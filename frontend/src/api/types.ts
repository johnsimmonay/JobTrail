/*
  TypeScript versions of the backend's Pydantic schemas (app/schemas.py).
  If a schema changes in the backend, change it here too.
  Later you can generate this file from FastAPI's /openapi.json
  (for example with the openapi-typescript package) instead of writing it by hand.
*/

// `as const` keeps the exact strings, so we can build a union type from the array.
export const APPLICATION_STATUSES = ['applied', 'interview', 'offer', 'rejected'] as const
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]

export const JOB_PLATFORMS = [
  'linkedin',
  'jobstreet',
  'indeed',
  'kalibrr',
  'company_website',
  'other',
] as const
export type JobPlatform = (typeof JOB_PLATFORMS)[number]

/** Body for POST /applications (ApplicationCreate). */
export interface ApplicationCreate {
  company_name: string
  job_title: string
  applied_date: string // "YYYY-MM-DD"
  status: ApplicationStatus
  source: JobPlatform | null
  job_url: string | null
  notes: string | null
  location: string | null
}

/** Body for PATCH /applications/{id}. Every field is optional: only sent fields change. */
export type ApplicationUpdate = Partial<ApplicationCreate>

/** What the API returns for one application (ApplicationRead). */
export interface Application extends ApplicationCreate {
  id: number
  created_at: string // ISO datetime
}

/** What GET /applications returns (ApplicationPage). */
export interface ApplicationPage {
  items: Application[]
  total: number
  limit: number
  offset: number
}

/** Query params accepted by GET /applications. */
export interface ApplicationListParams {
  status?: ApplicationStatus
  q?: string
  limit?: number
  offset?: number
}

export interface User {
  id: number
  email: string
  created_at: string
}

export interface Token {
  access_token: string
  token_type: string
}

export interface ReminderRead {
  job_id: string
  remind_at: string
}
