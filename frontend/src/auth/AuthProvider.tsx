import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getMe, login as loginRequest } from '../api/auth'
import { setUnauthorizedHandler } from '../api/client'
import { AuthContext, type AuthContextValue } from './AuthContext'
import { clearToken, getToken, setToken } from './token'

/*
  Holds the login state for the whole app.
  - The token is kept in React state (so the UI re-renders when it changes)
    AND in localStorage (so it survives a page refresh).
  - The current user is loaded with TanStack Query from GET /auth/me.
*/
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  // Passing a function to useState means getToken only runs on the first render.
  const [token, setTokenState] = useState<string | null>(getToken)

  const logout = useCallback(() => {
    clearToken()
    setTokenState(null)
    // Drop every cached response, so the next user never sees the previous user's data.
    queryClient.clear()
  }, [queryClient])

  const login = useCallback(async (email: string, password: string) => {
    const result = await loginRequest(email, password)
    setToken(result.access_token)
    setTokenState(result.access_token)
  }, [])

  // When any request gets a 401 with our token (expired after 30 minutes), log out.
  // The backend has no refresh token, so the user simply signs in again.
  useEffect(() => {
    setUnauthorizedHandler(logout)
    return () => setUnauthorizedHandler(null)
  }, [logout])

  const { data: user } = useQuery({
    queryKey: ['me', token],
    queryFn: getMe,
    enabled: token !== null, // don't ask "who am I?" when there is no token
    staleTime: Infinity, // the email won't change during a session
  })

  // useMemo keeps the same object between renders unless something inside changed,
  // so components using useAuth() don't re-render for no reason.
  const value = useMemo<AuthContextValue>(
    () => ({ token, user, login, logout }),
    [token, user, login, logout],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
