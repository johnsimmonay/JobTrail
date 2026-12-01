/*
  The one place that talks to the backend.
  Every API function goes through apiFetch, so headers, errors and
  "your session expired" handling are written once.
*/
import { getToken } from '../auth/token'

const API_URL = import.meta.env.VITE_API_URL ?? '/api'

/** An HTTP error from the API, with a message that is safe to show to the user. */
export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

/*
  The auth layer registers a function here (see AuthProvider).
  apiFetch calls it when the server rejects our token, so the user gets logged out.
  This avoids importing React code into this plain module.
*/
let onUnauthorized: (() => void) | null = null

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler
}

/*
  FastAPI sends errors as {"detail": ...}.
  - HTTPException: detail is a string, e.g. "Application not found!"
  - Validation (422): detail is a list of {loc, msg, type} objects
*/
function messageFromBody(body: unknown, fallback: string): string {
  if (typeof body !== 'object' || body === null || !('detail' in body)) {
    return fallback
  }
  const detail = (body as { detail: unknown }).detail
  if (typeof detail === 'string') {
    return detail
  }
  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((item) => (typeof item?.msg === 'string' ? item.msg : null))
      .filter(Boolean)
      .join('. ')
  }
  return fallback
}

type ApiOptions = Omit<RequestInit, 'body'> & {
  /** A plain object is sent as JSON. URLSearchParams is sent as a form. */
  body?: unknown
}

export async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { body, headers: extraHeaders, ...rest } = options
  const headers = new Headers(extraHeaders)

  const token = getToken()
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let requestBody: BodyInit | undefined
  if (body instanceof URLSearchParams) {
    // fetch sets Content-Type: application/x-www-form-urlencoded for us.
    requestBody = body
  } else if (body !== undefined) {
    headers.set('Content-Type', 'application/json')
    requestBody = JSON.stringify(body)
  }

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, { ...rest, headers, body: requestBody })
  } catch {
    // fetch only throws when no response arrived at all (server down, offline, CORS blocked).
    throw new ApiError(0, 'Could not reach the server. Is the API running?')
  }

  // 204 No Content (e.g. DELETE) has no body to parse.
  if (response.status === 204) {
    return undefined as T
  }

  const data: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    // A 401 while we *sent* a token means the token is expired or invalid.
    // (A 401 from the login form itself just means a wrong password.)
    if (response.status === 401 && token) {
      onUnauthorized?.()
    }
    throw new ApiError(response.status, messageFromBody(data, `Request failed (${response.status})`))
  }

  return data as T
}
