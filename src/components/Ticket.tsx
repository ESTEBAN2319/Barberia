import { getBranch, servicesByBranch } from '../data/salon'
import type { Booking } from '../lib/api'
import { duration, fromIsoDate, longDate, money, time12 } from '../lib/format'
import './ticket.css'

export default function Ticket({ booking, barberName, compact = false }: { booking: Booking; barberName?: string; compact?: boolean }) {
  const branch = getBranch(booking.branchId)
  const catalog = servicesByBranch[booking.branchId]
  const lines = booking.serviceIds.map((id, i) => ({
    id,
    name: booking.serviceNames[i] ?? id,
    price: catalog.find((s) => s.id === id)?.price ?? null,
  }))
  const cancelled = booking.status === 'cancelada'

  return (
    <article className={`ticket ${compact ? 'ticket--compact' : ''} ${cancelled ? 'ticket--void' : ''}`}>
      <header className="ticket__head">
        <span className="ticket__brand serif">{branch.name}</span>
        <span className="ticket__code">N.º {booking.code}</span>
      </header>

      <div className="ticket__when">
        <span className="serif ticket__time">{time12(booking.time)}</span>
        <span className="ticket__date">{longDate(fromIsoDate(booking.date))}</span>
      </div>

      <div className="ticket__perf" aria-hidden />

      <ul className="ticket__lines">
        {lines.map((s) => (
          <li key={s.id}>
            <span>{s.name}</span>
            <span>{money(s.price)}</span>
          </li>
        ))}
      </ul>
      <div className="ticket__total">
        <span>Total · {duration(booking.duration)}</span>
        <span>
          {money(booking.total)}
          {booking.hasQuote && ' + cotiz.'}
        </span>
      </div>

      {!compact && (
        <dl className="ticket__meta">
          <div>
            <dt>Barbero</dt>
            <dd>{barberName ?? '—'}</dd>
          </div>
          <div>
            <dt>Dirección</dt>
            <dd>
              {branch.address}, {branch.city}
            </dd>
          </div>
          <div>
            <dt>A nombre de</dt>
            <dd>{booking.client.name}</dd>
          </div>
        </dl>
      )}
      {cancelled && <span className="ticket__stamp">Cancelado</span>}
    </article>
  )
}
