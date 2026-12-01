import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './AuthContext'

/*
  A "protected route". Pages nested under it only render when logged in.
  Otherwise we redirect to /login and remember where the user wanted to go,
  so the login page can send them back there afterwards.

  Note: this is only for user experience. The real protection is the backend,
  which rejects every request without a valid token.
*/
export function RequireAuth() {
  const { token } = useAuth()
  const location = useLocation()

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  return <Outlet />
}

/*
  The opposite: login/register only render for logged-out users.
  This is also what moves the user on after a successful login: the moment
  the token is set, this component re-renders and redirects. It sends them to
  the page RequireAuth remembered, or to the list.
*/
export function GuestOnly() {
  const { token } = useAuth()
  const location = useLocation()
  if (token) {
    const from = (location.state as { from?: string } | null)?.from ?? '/applications'
    return <Navigate to={from} replace />
  }
  return <Outlet />
}
