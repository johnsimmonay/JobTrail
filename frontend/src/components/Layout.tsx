import { Link, NavLink, Outlet } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { Button } from './ui'

/** The frame around every logged-in page: top bar + page content. */
export function Layout() {
  const { user, logout } = useAuth()

  return (
    <div className="min-h-dvh">
      <header className="border-b border-stone-200 bg-stone-50/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-6 px-4 sm:px-6">
          <Link to="/applications" className="flex items-center gap-2 font-semibold tracking-tight">
            <Logo />
            JobTrail
          </Link>

          <nav className="flex items-center gap-1 text-sm">
            <NavLink
              to="/applications"
              className={({ isActive }) =>
                `rounded-md px-2.5 py-1.5 transition-colors duration-150 ${
                  isActive ? 'text-stone-900' : 'text-stone-500 hover:text-stone-900'
                }`
              }
            >
              Applications
            </NavLink>
          </nav>

          <div className="ml-auto flex items-center gap-3">
            {user && (
              <span className="hidden text-sm text-stone-500 sm:inline" title="Signed in">
                {user.email}
              </span>
            )}
            <Button variant="ghost" onClick={logout} className="px-2.5 py-1.5">
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>
    </div>
  )
}

export function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-6" aria-hidden="true">
      <rect width="32" height="32" rx="6" className="fill-stone-900" />
      <path
        d="M9 21.5h3.5l3-11h3.2l-3 11H19"
        fill="none"
        className="stroke-stone-50"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
