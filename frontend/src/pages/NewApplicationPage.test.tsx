import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { ApplicationCreate } from '../api/types'
import { renderApp } from '../test/render'
import { API, makeApplication, server } from '../test/server'

describe('NewApplicationPage', () => {
  it('creates an application and opens it', async () => {
    let sent: ApplicationCreate | undefined
    server.use(
      http.post(`${API}/applications`, async ({ request }) => {
        sent = (await request.json()) as ApplicationCreate
        return HttpResponse.json(makeApplication({ ...sent, id: 42 }), { status: 201 })
      }),
      http.get(`${API}/applications/42`, () =>
        HttpResponse.json(makeApplication({ ...sent, id: 42 })),
      ),
    )
    const user = userEvent.setup()
    renderApp('/applications/new')

    await user.type(await screen.findByLabelText('Company'), 'Globex')
    await user.type(screen.getByLabelText('Job title'), 'Junior Full-Stack Developer')
    await user.selectOptions(screen.getByLabelText('Status'), 'interview')
    await user.click(screen.getByRole('button', { name: 'Save application' }))

    expect(await screen.findByRole('heading', { name: 'Globex' })).toBeInTheDocument()
    expect(sent).toMatchObject({
      company_name: 'Globex',
      job_title: 'Junior Full-Stack Developer',
      status: 'interview',
      source: null, // empty select -> null, not ""
      job_url: null,
    })
  })

  it('shows field errors and sends nothing when required fields are empty', async () => {
    let called = false
    server.use(
      http.post(`${API}/applications`, () => {
        called = true
        return HttpResponse.json({}, { status: 201 })
      }),
    )
    const user = userEvent.setup()
    renderApp('/applications/new')

    await user.click(await screen.findByRole('button', { name: 'Save application' }))

    expect(await screen.findByText('Company is required')).toBeInTheDocument()
    expect(screen.getByText('Job title is required')).toBeInTheDocument()
    expect(called).toBe(false)
  })
})
