import { Link, useParams } from 'react-router-dom'
import Ticket from '../components/Ticket'
import { useBookings } from '../lib/bookings'
import { downloadIcs, whatsappLink } from '../lib/share'
import './confirmed.css'

export default function Confirmed() {
  const { id } = useParams()
  const booking = useBookings().find((b) => b.id === id)

  if (!booking) {
    return (
      <section className="wrap confirmed">
        <h1 className="serif confirmed__title">No encontramos ese turno.</h1>
        <Link to="/mis-turnos" className="btn btn--ghost">
          Ver mis turnos
        </Link>
      </section>
    )
  }

  return (
    <section className="wrap confirmed">
      <div className="confirmed__copy">
        <p className="eyebrow">Turno apartado</p>
        <h1 className="serif confirmed__title">
          Listo, {booking.client.name.split(' ')[0]}.
          <br />
          <em>Te esperamos.</em>
        </h1>
        <p className="confirmed__lead">
          Envíale el comprobante a la barbería por WhatsApp para que quede confirmado en su agenda. Llega unos minutos antes; si
          no puedes ir, cancélalo desde <Link to="/mis-turnos">Mis turnos</Link>.
        </p>
        <div className="confirmed__actions">
          <a className="btn btn--brick" href={whatsappLink(booking)} target="_blank" rel="noreferrer">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
            </svg>
            Enviar por WhatsApp
          </a>
          <button type="button" className="btn btn--ghost" onClick={() => downloadIcs(booking)}>
            Añadir al calendario
          </button>
        </div>
        <Link to="/" className="confirmed__home">
          ← Volver al inicio
        </Link>
      </div>
      <div className="confirmed__ticket">
        <Ticket booking={booking} />
      </div>
    </section>
  )
}
