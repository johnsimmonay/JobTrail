import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../test/render'
import { API, listResponse, makeApplication, server } from '../test/server'

const apps = [
  makeApplication({ id: 1, company_name: 'Acme', status: 'applied' }),
  makeApplication({ id: 2, company_name: 'Globex', status: 'interview' }),
  makeApplication({ id: 3, company_name: 'Initech', status: 'interview' }),
]

function useApps(list = apps) {
  server.use(http.get(`${API}/applications`, ({ request }) => HttpResponse.json(listResponse(list, new URL(request.url)))))
}

describe('ApplicationsPage', () => {
  it('lists the applications from the API', async () => {
    useApps()
    renderApp('/applications')

    const table = await screen.findByRole('table')
    expect(within(table).getByRole('link', { name: 'Acme' })).toBeInTheDocument()
    expect(within(table).getAllByRole('row')).toHaveLength(4) // header + 3
  })

  it('filters by status when a tab is clicked', async () => {
    useApps()
    const user = userEvent.setup()
    renderApp('/applications')
    await screen.findByRole('table')

    await user.click(screen.getByRole('button', { name: /Interview/ }))

    const table = await screen.findByRole('table')
    expect(await within(table).findByRole('link', { name: 'Globex' })).toBeInTheDocument()
    expect(within(table).queryByRole('link', { name: 'Acme' })).not.toBeInTheDocument()
  })

  it('shows status counts on the tabs', async () => {
    useApps()
    renderApp('/applications')
    expect(await screen.findByRole('button', { name: /^Interview\s*2$/ })).toBeInTheDocument()
  })

  it('shows a friendly empty state for a new user', async () => {
    useApps([])
    renderApp('/applications')
    expect(await screen.findByText('No applications yet')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Add your first application' })).toBeInTheDocument()
  })

  it('logs out when the token has expired', async () => {
    server.use(
      http.get(`${API}/applications`, () =>
        HttpResponse.json({ detail: 'Could not validate credentials' }, { status: 401 }),
      ),
    )
    renderApp('/applications')
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(localStorage.getItem('jobtrail.token')).toBeNull()
  })
})
