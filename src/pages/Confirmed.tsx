import { Link, useParams } from 'react-router-dom'
import { useEffect } from 'react'
import ReviewForm from '../components/ReviewForm'
import Ticket from '../components/Ticket'
import { WhatsAppIcon } from '../components/icons'
import { api } from '../lib/api'
import { useQuery } from '../lib/hooks'
import { downloadIcs, whatsappToShop } from '../lib/share'
import './confirmed.css'

export default function Confirmed() {
  const { id = '' } = useParams()
  const { data, loading } = useQuery(() => api.getBookings([id]), [id])
  const { data: barbers = [] } = useQuery(() => api.listBarbers(), [])
  const booking = data?.[0]
  const { data: rated } = useQuery(() => api.myReviews([id]), [id])

  // Al llegar desde el enlace "califica tu visita", baja directo al formulario.
  useEffect(() => {
    if (booking && rated && window.location.hash === '#calificar') {
      document.getElementById('calificar')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [booking, rated])

  if (loading) return <section className="wrap confirmed" />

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

  const barberName = barbers.find((b) => b.id === booking.barberId)?.name

  if (booking.status === 'completada') {
    return (
      <section className="wrap confirmed">
        <div className="confirmed__copy">
          <p className="eyebrow">Turno atendido</p>
          <h1 className="serif confirmed__title">
            Gracias por venir, {booking.client.name.split(' ')[0]}.
            <br />
            <em>¿Cómo te fue?</em>
          </h1>
          <p className="confirmed__lead">Tu opinión le llega al barbero y aparece en la página para ayudar a otros clientes.</p>
          {rated && <ReviewForm booking={booking} barberName={barberName} done={rated[booking.id]} />}
          <div className="confirmed__actions">
            <Link to={`/reservar?sede=${booking.branchId}`} className="btn btn--ghost">
              Reservar otra vez
            </Link>
          </div>
        </div>
        <div className="confirmed__ticket">
          <Ticket booking={booking} barberName={barberName} />
        </div>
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
          Tu turno ya quedó en la agenda{barberName ? ` de ${barberName}` : ''}. Si quieres, envía el comprobante por WhatsApp. Si no
          puedes ir, cancélalo desde <Link to="/mis-turnos">Mis turnos</Link> para liberar la hora.
        </p>
        <div className="confirmed__actions">
          <a className="btn btn--gold" href={whatsappToShop(booking, barberName)} target="_blank" rel="noreferrer">
            <WhatsAppIcon />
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
        <Ticket booking={booking} barberName={barberName} />
      </div>
    </section>
  )
}
