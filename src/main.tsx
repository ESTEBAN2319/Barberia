import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import '@fontsource-variable/geist'
import '@fontsource-variable/jetbrains-mono'
import './styles/base.css'
import Layout from './components/Layout'
import Home from './pages/Home'
import Book from './pages/Book'
import Confirmed from './pages/Confirmed'
import MyBookings from './pages/MyBookings'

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
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="reservar" element={<Book />} />
          <Route path="turno/:id" element={<Confirmed />} />
          <Route path="mis-turnos" element={<MyBookings />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
