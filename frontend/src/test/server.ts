/*
  A tiny in-memory version of the JobTrail API for tests, built with MSW.
  MSW intercepts fetch() at the network level, so the app code under test is
  exactly the code that runs in the browser: nothing is mocked inside it.
*/
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import type { Application, ApplicationPage } from '../api/types'

export const API = '/api'
export const TEST_TOKEN = 'test-token'

export function makeApplication(overrides: Partial<Application> = {}): Application {
  return {
    id: 1,
    company_name: 'Acme',
    job_title: 'Backend Developer',
    applied_date: '2026-11-20',
    status: 'applied',
    source: 'linkedin',
    job_url: null,
    notes: null,
    location: 'Singapore',
    created_at: '2026-11-20T08:00:00Z',
    ...overrides,
  }
}

/** Mimics GET /applications: filter by status and q, then slice by limit/offset. */
export function listResponse(all: Application[], url: URL): ApplicationPage {
  const status = url.searchParams.get('status')
  const q = url.searchParams.get('q')?.toLowerCase()
  const limit = Number(url.searchParams.get('limit') ?? 20)
  const offset = Number(url.searchParams.get('offset') ?? 0)
  const filtered = all.filter(
    (app) =>
      (!status || app.status === status) &&
      (!q || `${app.company_name} ${app.job_title}`.toLowerCase().includes(q)),
  )
  return { items: filtered.slice(offset, offset + limit), total: filtered.length, limit, offset }
}

// Default handlers. A test can replace any of them with server.use(...).
export const handlers = [
  http.get(`${API}/auth/me`, () =>
    HttpResponse.json({ id: 1, email: 'monay@example.com', created_at: '2026-11-01T00:00:00Z' }),
  ),
  http.get(`${API}/applications`, ({ request }) =>
    HttpResponse.json(listResponse([makeApplication()], new URL(request.url))),
  ),
]

export const server = setupServer(...handlers)
