import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { branches } from '../data/salon'
import { LockIcon, WhatsAppIcon } from './icons'
import { openStatus } from '../lib/hours'
import { useMyBookings } from '../lib/bookings'
import { isoDate } from '../lib/format'
import FoxMark from './FoxMark'
import './layout.css'

function Wordmark() {
  return (
    <Link to="/" className="wordmark" aria-label="Chicago Utopia Studio, inicio">
      <FoxMark className="wordmark__mark" />
      <span className="wordmark__lockup">
        <span className="wordmark__text">
          <span className="serif">Chicago</span>
          <em className="serif">Utopía</em>
        </span>
        <span className="wordmark__kicker">Barber Studio</span>
      </span>
    </Link>
  )
}

/** Franja superior: si cada sede está abierta ahora mismo, y WhatsApp a la mano. */
function StatusStrip() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(t)
  }, [])
  const states = branches.map((b) => ({ b, st: openStatus(b, now) }))
  return (
    <div className="strip">
      <div className="wrap strip__inner">
        <div className="strip__track">
          <div className="strip__marquee">
            {[0, 1].map((copy) => (
              <ul key={copy} className="strip__list" aria-hidden={copy === 1 || undefined}>
                {states.map(({ b, st }) => (
                  <li key={b.id} className={st.open ? 'is-open' : ''}>
                    <span className="strip__dot" aria-hidden />
                    <strong>{b.short}</strong>
                    <span className="strip__city">{b.city}</span>
                    <span className="strip__state">{st.label}</span>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
        <a className="strip__wa" href={`https://wa.me/${branches[0].whatsapp}`} target="_blank" rel="noreferrer">
          <WhatsAppIcon size={14} />
          <span>Escríbenos</span>
        </a>
      </div>
    </div>
  )
}

/** Sección de la página de inicio que se está viendo, para marcarla en el menú. */
function useSectionInView(enabled: boolean) {
  const [current, setCurrent] = useState<string | null>(null)
  useEffect(() => {
    if (!enabled) return setCurrent(null)
    const ids = ['servicios', 'sedes']
    const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e)
    const seen = new Map<string, boolean>()
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => seen.set(e.target.id, e.isIntersecting))
        setCurrent(ids.find((id) => seen.get(id)) ?? null)
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [enabled])
  return current
}

function useScrolled() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return scrolled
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
  const isHome = pathname === '/'
  const scrolled = useScrolled()
  const section = useSectionInView(isHome)

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView()
    } else {
      window.scrollTo(0, 0)
    }
  }, [pathname, hash])

  return (
    <div className={`shell ${inBooking ? 'shell--booking' : ''}`}>
      {isHome && <StatusStrip />}
      <header className={`topbar ${scrolled ? 'is-scrolled' : ''} ${isHome ? 'topbar--home' : ''}`}>
        <div className="wrap topbar__inner">
          <Wordmark />
          <nav className="topbar__nav" aria-label="Principal">
            <Link to="/#servicios" className={section === 'servicios' ? 'active' : ''}>
              Servicios
            </Link>
            <Link to="/#sedes" className={section === 'sedes' ? 'active' : ''}>
              Sedes
            </Link>
            <NavLink to="/mis-turnos">
              Mis turnos{upcoming > 0 && <span className="badge">{upcoming}</span>}
            </NavLink>
          </nav>
          <span className="topbar__sep" aria-hidden />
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
