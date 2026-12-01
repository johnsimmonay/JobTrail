import { apiFetch } from './client'
import type {
  Application,
  ApplicationCreate,
  ApplicationListParams,
  ApplicationPage,
  ApplicationUpdate,
  ReminderRead,
} from './types'

export function listApplications(params: ApplicationListParams = {}): Promise<ApplicationPage> {
  // Only add params that have a value, so we never send "?status=undefined".
  const search = new URLSearchParams()
  if (params.status) search.set('status', params.status)
  if (params.q) search.set('q', params.q)
  if (params.limit !== undefined) search.set('limit', String(params.limit))
  if (params.offset !== undefined) search.set('offset', String(params.offset))

  const query = search.toString()
  return apiFetch<ApplicationPage>(`/applications${query ? `?${query}` : ''}`)
}

export function getApplication(id: number): Promise<Application> {
  return apiFetch<Application>(`/applications/${id}`)
}

export function createApplication(data: ApplicationCreate): Promise<Application> {
  return apiFetch<Application>('/applications', { method: 'POST', body: data })
}

export function updateApplication(id: number, data: ApplicationUpdate): Promise<Application> {
  return apiFetch<Application>(`/applications/${id}`, { method: 'PATCH', body: data })
}

export function deleteApplication(id: number): Promise<void> {
  return apiFetch<void>(`/applications/${id}`, { method: 'DELETE' })
}

export function createReminder(id: number, days: number): Promise<ReminderRead> {
  return apiFetch<ReminderRead>(`/applications/${id}/reminders`, {
    method: 'POST',
    body: { days },
  })
}
