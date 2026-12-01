import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../test/render'
import { API, server, TEST_TOKEN } from '../test/server'

describe('LoginPage', () => {
  it('redirects to /login when not signed in', async () => {
    renderApp('/applications', { loggedIn: false })
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('shows validation errors without calling the API', async () => {
    const user = userEvent.setup()
    renderApp('/login', { loggedIn: false })

    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument()
    expect(screen.getByText('Enter your password')).toBeInTheDocument()
  })

  it('shows the API error for a wrong password', async () => {
    server.use(
      http.post(`${API}/auth/login`, () =>
        HttpResponse.json({ detail: 'Incorrect email or password' }, { status: 401 }),
      ),
    )
    const user = userEvent.setup()
    renderApp('/login', { loggedIn: false })

    await user.type(screen.getByLabelText('Email'), 'monay@example.com')
    await user.type(screen.getByLabelText('Password'), 'wrong-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Incorrect email or password')).toBeInTheDocument()
  })

  it('sends a form body and opens the applications list on success', async () => {
    let sentBody = ''
    server.use(
      http.post(`${API}/auth/login`, async ({ request }) => {
        sentBody = await request.text()
        return HttpResponse.json({ access_token: TEST_TOKEN, token_type: 'bearer' })
      }),
    )
    const user = userEvent.setup()
    renderApp('/login', { loggedIn: false })

    await user.type(screen.getByLabelText('Email'), 'monay@example.com')
    await user.type(screen.getByLabelText('Password'), 'correct-horse')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('heading', { name: 'Applications' })).toBeInTheDocument()
    // OAuth2PasswordRequestForm wants `username`, not `email`.
    expect(new URLSearchParams(sentBody).get('username')).toBe('monay@example.com')
    expect(localStorage.getItem('jobtrail.token')).toBe(TEST_TOKEN)
  })
})

describe('after signing in', () => {
  it('returns to the page the user originally asked for', async () => {
    server.use(
      http.post(`${API}/auth/login`, () => HttpResponse.json({ access_token: TEST_TOKEN, token_type: 'bearer' })),
      http.get(`${API}/applications/7`, () =>
        HttpResponse.json({
          id: 7, company_name: 'Globex', job_title: 'Dev', applied_date: '2026-11-01', status: 'offer',
          source: null, job_url: null, notes: null, location: null, created_at: '2026-11-01T00:00:00Z',
        }),
      ),
    )
    const user = userEvent.setup()
    renderApp('/applications/7', { loggedIn: false })

    await user.type(await screen.findByLabelText('Email'), 'monay@example.com')
    await user.type(screen.getByLabelText('Password'), 'correct-horse')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('heading', { name: 'Globex' })).toBeInTheDocument()
  })
})
