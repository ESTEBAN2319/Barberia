import { Link } from 'react-router-dom'
import Ticket from '../components/Ticket'
import { api, type Booking } from '../lib/api'
import { useMyBookings } from '../lib/bookings'
import { isoDate } from '../lib/format'
import { useQuery } from '../lib/hooks'
import { whatsappToShop } from '../lib/share'
import './mybookings.css'

const byDate = (a: Booking, b: Booking) => (a.date + a.time).localeCompare(b.date + b.time)

export default function MyBookings() {
  const { data: bookings = [], loading } = useMyBookings()
  const { data: barbers = [] } = useQuery(() => api.listBarbers(), [])
  const nameOf = (id: string | null) => barbers.find((b) => b.id === id)?.name
  const today = isoDate(new Date())
  const upcoming = bookings.filter((b) => b.date >= today && b.status === 'confirmada').sort(byDate)
  const past = bookings
    .filter((b) => b.date < today || b.status !== 'confirmada')
    .sort(byDate)
    .reverse()

  return (
    <section className="wrap mine">
      <p className="eyebrow">Mis turnos</p>
      <h1 className="serif mine__title">{loading ? ' ' : upcoming.length ? 'Lo que viene' : 'Nada en agenda todavía'}</h1>

      {!loading && upcoming.length === 0 && (
        <div className="mine__empty">
          <p>Cuando reserves desde este dispositivo, tu comprobante aparecerá aquí.</p>
          <Link to="/reservar" className="btn btn--gold">
            Reservar turno <span className="arrow">→</span>
          </Link>
        </div>
      )}

      <div className="mine__grid">
        {upcoming.map((b) => (
          <div key={b.id} className="mine__item">
            <Ticket booking={b} barberName={nameOf(b.barberId)} compact />
            <div className="mine__actions">
              <a className="btn btn--ghost btn--sm" href={whatsappToShop(b, nameOf(b.barberId))} target="_blank" rel="noreferrer">
                WhatsApp
              </a>
              <button
                type="button"
                className="btn btn--ghost btn--sm mine__cancel"
                onClick={() => {
                  if (confirm('¿Cancelar este turno? La hora quedará libre para otra persona.')) api.cancelBooking(b.id)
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
              <Ticket key={b.id} booking={b} barberName={nameOf(b.barberId)} compact />
            ))}
          </div>
        </>
      )}
    </section>
  )
}
