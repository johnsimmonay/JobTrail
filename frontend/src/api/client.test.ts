import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { setToken } from '../auth/token'
import { API, server } from '../test/server'
import { ApiError, apiFetch, setUnauthorizedHandler } from './client'

describe('apiFetch', () => {
  afterEach(() => setUnauthorizedHandler(null))

  it('sends the token as a Bearer header', async () => {
    setToken('abc')
    let authHeader: string | null = null
    server.use(
      http.get(`${API}/ping`, ({ request }) => {
        authHeader = request.headers.get('Authorization')
        return HttpResponse.json({ ok: true })
      }),
    )
    await apiFetch('/ping')
    expect(authHeader).toBe('Bearer abc')
  })

  it('uses a string "detail" from FastAPI as the error message', async () => {
    server.use(http.get(`${API}/ping`, () => HttpResponse.json({ detail: 'Application not found!' }, { status: 404 })))
    await expect(apiFetch('/ping')).rejects.toMatchObject({ status: 404, message: 'Application not found!' })
  })

  it('joins the messages of a 422 validation error', async () => {
    server.use(
      http.get(`${API}/ping`, () =>
        HttpResponse.json(
          { detail: [{ loc: ['body', 'days'], msg: 'Input should be less than or equal to 100', type: 'x' }] },
          { status: 422 },
        ),
      ),
    )
    await expect(apiFetch('/ping')).rejects.toThrow('Input should be less than or equal to 100')
  })

  it('calls the unauthorized handler on a 401 when a token was sent', async () => {
    setToken('expired')
    const handler = vi.fn()
    setUnauthorizedHandler(handler)
    server.use(http.get(`${API}/ping`, () => HttpResponse.json({ detail: 'Could not validate credentials' }, { status: 401 })))

    await expect(apiFetch('/ping')).rejects.toBeInstanceOf(ApiError)
    expect(handler).toHaveBeenCalledOnce()
  })

  it('does not call the unauthorized handler on a 401 without a token (wrong password)', async () => {
    const handler = vi.fn()
    setUnauthorizedHandler(handler)
    server.use(http.post(`${API}/auth/login`, () => HttpResponse.json({ detail: 'Incorrect email or password' }, { status: 401 })))

    await expect(apiFetch('/auth/login', { method: 'POST' })).rejects.toThrow('Incorrect email or password')
    expect(handler).not.toHaveBeenCalled()
  })
})
