/*
  Runs before every test file.
  - Adds DOM matchers like toBeInTheDocument().
  - Starts MSW, a fake backend that answers fetch() calls inside tests.
*/
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { server } from './server'

// 'error' makes a test fail loudly if the app calls an endpoint we forgot to mock.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  cleanup()
  server.resetHandlers() // undo per-test server.use(...) overrides
  localStorage.clear()
})
afterAll(() => server.close())
