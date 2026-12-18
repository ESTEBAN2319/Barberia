import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import '@fontsource-variable/geist'
import '@fontsource-variable/jetbrains-mono'
import './styles/base.css'
import Layout from './components/Layout'
import { AuthProvider } from './lib/auth'
import Home from './pages/Home'
import Book from './pages/Book'
import Confirmed from './pages/Confirmed'
import MyBookings from './pages/MyBookings'

// El panel se descarga solo cuando alguien del equipo entra
const AdminLayout = lazy(() => import('./admin/AdminLayout'))
const Login = lazy(() => import('./admin/Login'))
const Agenda = lazy(() => import('./admin/Agenda'))
const Clients = lazy(() => import('./admin/Clients'))
const Earnings = lazy(() => import('./admin/Earnings'))
const StaffReviews = lazy(() => import('./admin/Reviews'))
const Team = lazy(() => import('./admin/Team'))
const Account = lazy(() => import('./admin/Account'))

function NotFound() {
  return (
    <section className="wrap" style={{ padding: '96px var(--gutter)' }}>
      <p className="eyebrow">404</p>
      <h1 className="serif" style={{ fontSize: '3rem', margin: '0.5rem 0 1.5rem' }}>
        Esta página se fue sin pagar.
      </h1>
      <Link to="/" className="btn btn--ghost">
        Volver al inicio
      </Link>
    </section>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<div className="adm-loading" style={{ minHeight: '100dvh' }} />}>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="reservar" element={<Book />} />
              <Route path="turno/:id" element={<Confirmed />} />
              <Route path="mis-turnos" element={<MyBookings />} />
              <Route path="*" element={<NotFound />} />
            </Route>
            <Route path="admin/ingresar" element={<Login />} />
            <Route path="admin" element={<AdminLayout />}>
              <Route index element={<Agenda />} />
              <Route path="clientes" element={<Clients />} />
              <Route path="ganancias" element={<Earnings />} />
              <Route path="resenas" element={<StaffReviews />} />
              <Route path="equipo" element={<Team />} />
              <Route path="cuenta" element={<Account />} />
            </Route>
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
