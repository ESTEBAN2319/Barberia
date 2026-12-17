import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { branches } from '../data/salon'
import { LockIcon } from './icons'
import { useMyBookings } from '../lib/bookings'
import { isoDate } from '../lib/format'
import './layout.css'

function Wordmark() {
  return (
    <Link to="/" className="wordmark" aria-label="Chicago Utopia Studio, inicio">
      <span className="wordmark__pole pole" aria-hidden />
      <span className="wordmark__text">
        <span className="serif">Chicago</span>
        <em className="serif">Utopía</em>
      </span>
    </Link>
  )
}

function useUpcomingCount() {
  const { data: bookings = [] } = useMyBookings()
  const today = isoDate(new Date())
  return bookings.filter((b) => b.status === 'confirmada' && b.date >= today).length
}

export default function Layout() {
  const { pathname, hash } = useLocation()
  const upcoming = useUpcomingCount()
  const inBooking = pathname.startsWith('/reservar')

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView()
    } else {
      window.scrollTo(0, 0)
    }
  }, [pathname, hash])

  return (
    <div className={`shell ${inBooking ? 'shell--booking' : ''}`}>
      <header className="topbar">
        <div className="wrap topbar__inner">
          <Wordmark />
          <nav className="topbar__nav" aria-label="Principal">
            <Link to="/#servicios">Servicios</Link>
            <Link to="/#sedes">Sedes</Link>
            <NavLink to="/mis-turnos">
              Mis turnos{upcoming > 0 && <span className="badge">{upcoming}</span>}
            </NavLink>
          </nav>
          <Link to="/admin" className="topbar__staff" title="Acceso solo para el equipo" aria-label="Acceso del equipo">
            <LockIcon />
            <span>Barberos</span>
          </Link>
          {!inBooking && (
            <Link to="/reservar" className="btn btn--gold btn--sm topbar__cta">
              Reservar
            </Link>
          )}
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      {!inBooking && (
        <footer className="footer">
          <div className="wrap footer__inner">
            <div>
              <Wordmark />
              <p className="footer__tag">Barbería y visagismo. Boyacá, Colombia.</p>
            </div>
            {branches.map((b) => (
              <div key={b.id} className="footer__col">
                <p className="eyebrow">{b.city}</p>
                <p>{b.name}</p>
                <p className="muted">{b.address}</p>
              </div>
            ))}
            <div className="footer__col">
              <p className="eyebrow">Contacto</p>
              <a href={`https://wa.me/${branches[0].whatsapp}`} target="_blank" rel="noreferrer">
                WhatsApp
              </a>
              {/* PENDIENTE: enlace de Instagram del negocio */}
              <Link to="/mis-turnos">Mis turnos</Link>
              <Link to="/admin">Acceso equipo</Link>
            </div>
          </div>
          <div className="wrap footer__legal">© {new Date().getFullYear()} Chicago Utopia Studio</div>
        </footer>
      )}

      <nav className="tabbar" aria-label="Navegación inferior">
        <NavLink to="/" end>
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M4 10.5 12 4l8 6.5V20h-5v-6H9v6H4z" />
          </svg>
          Inicio
        </NavLink>
        <NavLink to="/reservar" className="tabbar__main">
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M6 3v3M18 3v3M3.5 9h17M5 5h14a1.5 1.5 0 0 1 1.5 1.5V19A1.5 1.5 0 0 1 19 20.5H5A1.5 1.5 0 0 1 3.5 19V6.5A1.5 1.5 0 0 1 5 5Zm7 7v5m-2.5-2.5h5" />
          </svg>
          Reservar
        </NavLink>
        <NavLink to="/mis-turnos">
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M8 4h8M8 4a2 2 0 0 0-2 2v14l6-3 6 3V6a2 2 0 0 0-2-2" />
          </svg>
          Mis turnos
          {upcoming > 0 && <span className="badge">{upcoming}</span>}
        </NavLink>
      </nav>
    </div>
  )
}
