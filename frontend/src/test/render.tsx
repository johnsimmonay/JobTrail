import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { App } from '../App'
import { AuthProvider } from '../auth/AuthProvider'
import { setToken } from '../auth/token'
import { TEST_TOKEN } from './server'

/*
  Renders the whole app at a given URL, with the same providers as main.tsx.
  MemoryRouter keeps the URL in memory instead of the real address bar.
*/
export function renderApp(path: string, { loggedIn = true } = {}) {
  if (loggedIn) setToken(TEST_TOKEN)

  // A fresh cache per test, and no retries, so a failing request fails at once.
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}
