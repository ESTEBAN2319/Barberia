import FoxMark from '../components/FoxMark'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import { CalendarIcon, LogoutIcon, MoneyIcon, ScissorsIcon, StarIcon, UserIcon, UsersIcon } from '../components/icons'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import './admin.css'

export default function AdminLayout() {
  const { staff, ready, signOut } = useAuth()
  const location = useLocation()

  if (!ready) return <div className="adm-loading" aria-busy="true" />
  if (!staff) return <Navigate to="/admin/ingresar" replace state={{ from: location.pathname }} />

  const isOwner = staff.role === 'owner'
  const links = [
    { to: '/admin', label: 'Agenda', icon: <CalendarIcon />, end: true },
    { to: '/admin/clientes', label: 'Clientes', icon: <UsersIcon /> },
    { to: '/admin/ganancias', label: 'Ganancias', icon: <MoneyIcon /> },
    { to: '/admin/resenas', label: 'Reseñas', icon: <StarIcon /> },
    ...(isOwner ? [{ to: '/admin/equipo', label: 'Equipo', icon: <ScissorsIcon /> }] : []),
    { to: '/admin/cuenta', label: 'Mi cuenta', icon: <UserIcon /> },
  ]

  return (
    <div className="adm">
      <aside className="adm-side">
        <Link to="/admin" className="adm-brand">
          <FoxMark size={30} />
          <span>
            <span className="serif">Chicago</span> <em className="serif">Utopía</em>
            <small>Panel</small>
          </span>
        </Link>
        <nav className="adm-nav" aria-label="Panel">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end}>
              {l.icon}
              <span>{l.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="adm-me">
          <div className="adm-me__avatar">{staff.photo ? <img src={staff.photo} alt="" /> : staff.name.charAt(0)}</div>
          <div className="adm-me__info">
            <strong>{staff.name}</strong>
            <small>{isOwner ? 'Jefe · acceso total' : 'Barbero'}</small>
          </div>
          <button type="button" className="adm-icon-btn" onClick={signOut} title="Cerrar sesión" aria-label="Cerrar sesión">
            <LogoutIcon />
          </button>
        </div>
        <Link to="/" className="adm-site">
          Ver la página pública ↗
        </Link>
      </aside>

      <main className="adm-main">
        {api.mode === 'demo' && (
          <p className="adm-demo">
            <strong>Modo demo.</strong> Los datos viven solo en este navegador. Conecta Supabase para usarlo de verdad.
          </p>
        )}
        <Outlet />
      </main>

      <nav className="adm-tabs" aria-label="Panel">
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end}>
            {l.icon}
            <span>{l.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
