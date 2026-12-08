import { Navigate, Route, Routes } from 'react-router'
import { GuestOnly, RequireAuth } from './auth/RequireAuth'
import { Layout } from './components/Layout'
import { ApplicationDetailPage } from './pages/ApplicationDetailPage'
import { ApplicationsPage } from './pages/ApplicationsPage'
import { EditApplicationPage } from './pages/EditApplicationPage'
import { LoginPage } from './pages/LoginPage'
import { NewApplicationPage } from './pages/NewApplicationPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RegisterPage } from './pages/RegisterPage'

/*
  The route map. Nesting does two jobs:
  - <RequireAuth> / <GuestOnly> wrap groups of pages and decide if they may render.
  - <Layout> draws the top bar once; the child page appears where it puts <Outlet />.
*/
export function App() {
  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route path="/applications" element={<ApplicationsPage />} />
          {/* "new" must be its own route, or it would match ":id" with id = "new". */}
          <Route path="/applications/new" element={<NewApplicationPage />} />
          <Route path="/applications/:id" element={<ApplicationDetailPage />} />
          <Route path="/applications/:id/edit" element={<EditApplicationPage />} />
        </Route>
      </Route>

      <Route path="/" element={<Navigate to="/applications" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
