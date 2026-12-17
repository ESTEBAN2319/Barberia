import type { CSSProperties } from 'react'
import { getBranch } from '../data/salon'
import type { Booking } from '../lib/api'
import { toMin } from '../lib/api/shared'
import { time12 } from '../lib/format'

/** Píxeles por minuto: una hora = 84 px */
const PPM = 1.4

export interface TimelineColumn {
  id: string
  name: string
  photo?: string
}

const label = (min: number) => time12(`${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`)

/**
 * Franja horaria del día: una columna por barbero, los turnos como bloques
 * ubicados en su hora real y los huecos libres a la vista.
 */
export default function Timeline({
  bookings,
  columns,
  open,
  close,
  nowMin,
  showBranch,
  onSelect,
}: {
  bookings: Booking[]
  columns: TimelineColumn[]
  open: number
  close: number
  nowMin: number | null
  showBranch: boolean
  onSelect: (id: string) => void
}) {
  const height = (close - open) * PPM
  const hours: number[] = []
  for (let m = open; m <= close; m += 60) hours.push(m)

  return (
    <div className="tl" style={{ '--tl-h': `${height}px`, '--tl-slot': `${30 * PPM}px`, '--tl-cols': columns.length } as CSSProperties}>
      <div className="tl__scroll">
        <div className="tl__head">
          <div className="tl__corner" />
          {columns.map((c) => {
            const n = bookings.filter((b) => (b.barberId ?? 'none') === c.id && b.status !== 'cancelada').length
            return (
              <div key={c.id} className="tl__col-head">
                <span className="tl__avatar">{c.photo ? <img src={c.photo} alt="" /> : c.name.charAt(0)}</span>
                <span className="tl__who">
                  <strong>{c.name}</strong>
                  <small>{n ? `${n} ${n === 1 ? 'turno' : 'turnos'}` : 'Libre todo el día'}</small>
                </span>
              </div>
            )
          })}
        </div>

        <div className="tl__body">
          <div className="tl__hours" aria-hidden>
            {hours.map((m) => (
              <span key={m} style={{ top: (m - open) * PPM }}>
                {label(m).replace(':00', '')}
              </span>
            ))}
          </div>

          {columns.map((c) => (
            <div key={c.id} className="tl__col">
              {bookings
                .filter((b) => (b.barberId ?? 'none') === c.id)
                .map((b) => {
                  const start = toMin(b.time)
                  const h = b.duration * PPM
                  return (
                    <button
                      key={b.id}
                      type="button"
                      className={`tl__block tl__block--${b.status} ${h < 46 ? 'tl__block--short' : ''}`}
                      style={{ top: (start - open) * PPM, height: Math.max(h, 26) }}
                      onClick={() => onSelect(b.id)}
                      title={`${b.client.name} — ${b.serviceNames.join(' + ')}`}
                    >
                      <span className="tl__time">
                        {time12(b.time)} – {label(start + b.duration)}
                      </span>
                      <strong>{b.client.name}</strong>
                      <span className="tl__svc">
                        {b.serviceNames.join(' + ')}
                        {showBranch && ` · ${getBranch(b.branchId).short}`}
                      </span>
                    </button>
                  )
                })}
            </div>
          ))}

          {nowMin !== null && nowMin >= open && nowMin <= close && (
            <div className="tl__now" style={{ top: (nowMin - open) * PPM }} aria-label="Hora actual">
              <span>{label(nowMin)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
