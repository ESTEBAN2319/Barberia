import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import ConfirmDialog from '../components/ConfirmDialog'
import { Stars } from '../components/Stars'
import Ticket from '../components/Ticket'
import { api, type Booking } from '../lib/api'
import { useMyBookings } from '../lib/bookings'
import { fromIsoDate, isoDate, longDate, time12 } from '../lib/format'
import { useQuery } from '../lib/hooks'
import { whatsappToShop } from '../lib/share'
import './mybookings.css'

const byDate = (a: Booking, b: Booking) => (a.date + a.time).localeCompare(b.date + b.time)

export default function MyBookings() {
  const { data: bookings = [], loading } = useMyBookings()
  const { data: barbers = [] } = useQuery(() => api.listBarbers(), [])
  const nameOf = (id: string | null) => barbers.find((b) => b.id === id)?.name
  const [asking, setAsking] = useState<Booking | null>(null)
  const closeAsk = useCallback(() => setAsking(null), [])
  const today = isoDate(new Date())
  const upcoming = bookings.filter((b) => b.date >= today && b.status === 'confirmada').sort(byDate)
  const past = bookings
    .filter((b) => b.date < today || b.status !== 'confirmada')
    .sort(byDate)
    .reverse()
  const attendedIds = past.filter((b) => b.status === 'completada').map((b) => b.id)
  const { data: rated = {} } = useQuery(() => api.myReviews(attendedIds), [attendedIds.join()])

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
                onClick={() => setAsking(b)}
              >
                Cancelar
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={asking !== null}
        title="¿Cancelar tu turno?"
        confirmLabel="Sí, cancelar"
        cancelLabel="No, conservarlo"
        onConfirm={() => asking && api.cancelBooking(asking.id)}
        onClose={closeAsk}
        consequence="La hora queda libre para otra persona. Si luego quieres venir, tendrás que reservar de nuevo."
      >
        {asking && (
          <>
            <strong>{asking.serviceNames.join(' + ')}</strong>
            <span className="muted">
              {longDate(fromIsoDate(asking.date))} · {time12(asking.time)}
              {nameOf(asking.barberId) ? ` · con ${nameOf(asking.barberId)}` : ''}
            </span>
          </>
        )}
      </ConfirmDialog>

      {past.length > 0 && (
        <>
          <h2 className="mine__sub">Historial</h2>
          <div className="mine__grid mine__grid--past">
            {past.map((b) => (
              <div key={b.id} className="mine__item">
                <Ticket booking={b} barberName={nameOf(b.barberId)} compact />
                {b.status === 'completada' && (
                  <div className="mine__actions">
                    {rated[b.id] ? (
                      <span className="mine__rated">
                        <Stars value={rated[b.id]} size={15} /> Tu reseña
                      </span>
                    ) : (
                      <Link to={`/turno/${b.id}#calificar`} className="btn btn--gold btn--sm">
                        ★ Calificar visita
                      </Link>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
