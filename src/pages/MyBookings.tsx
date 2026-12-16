import { Link } from 'react-router-dom'
import Ticket from '../components/Ticket'
import { cancelBooking, useBookings, type Booking } from '../lib/bookings'
import { isoDate } from '../lib/format'
import { whatsappLink } from '../lib/share'
import './mybookings.css'

const byDate = (a: Booking, b: Booking) => (a.date + a.time).localeCompare(b.date + b.time)

export default function MyBookings() {
  const bookings = useBookings()
  const today = isoDate(new Date())
  const upcoming = bookings.filter((b) => b.date >= today && b.status === 'confirmada').sort(byDate)
  const past = bookings
    .filter((b) => b.date < today || b.status === 'cancelada')
    .sort(byDate)
    .reverse()

  return (
    <section className="wrap mine">
      <p className="eyebrow">Mis turnos</p>
      <h1 className="serif mine__title">{upcoming.length ? 'Lo que viene' : 'Nada en agenda todavía'}</h1>

      {upcoming.length === 0 && (
        <div className="mine__empty">
          <p>Cuando reserves, tu comprobante aparecerá aquí, incluso sin conexión.</p>
          <Link to="/reservar" className="btn btn--brick">
            Reservar turno <span className="arrow">→</span>
          </Link>
        </div>
      )}

      <div className="mine__grid">
        {upcoming.map((b) => (
          <div key={b.id} className="mine__item">
            <Ticket booking={b} compact />
            <div className="mine__actions">
              <a className="btn btn--ghost btn--sm" href={whatsappLink(b)} target="_blank" rel="noreferrer">
                WhatsApp
              </a>
              <button
                type="button"
                className="btn btn--ghost btn--sm mine__cancel"
                onClick={() => {
                  if (confirm('¿Cancelar este turno?')) cancelBooking(b.id)
                }}
              >
                Cancelar
              </button>
            </div>
          </div>
        ))}
      </div>

      {past.length > 0 && (
        <>
          <h2 className="mine__sub">Historial</h2>
          <div className="mine__grid mine__grid--past">
            {past.map((b) => (
              <Ticket key={b.id} booking={b} compact />
            ))}
          </div>
        </>
      )}
    </section>
  )
}
