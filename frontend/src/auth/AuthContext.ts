import { createContext, useContext } from 'react'
import type { User } from '../api/types'

export interface AuthContextValue {
  /** The JWT, or null when logged out. */
  token: string | null
  /** The logged-in user from GET /auth/me (undefined while it loads). */
  user: User | undefined
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

// The context starts as null so useAuth can tell when a component
// is rendered outside <AuthProvider> and fail with a clear message.
export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (value === null) {
    throw new Error('useAuth must be used inside <AuthProvider>')
  }
  return value
}
