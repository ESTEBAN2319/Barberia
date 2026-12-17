import { useMemo, useState } from 'react'
import { PhoneIcon, SearchIcon, WhatsAppIcon } from '../components/icons'
import { getBranch } from '../data/salon'
import { api, type Booking } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fromIsoDate, isoDate, money, time12 } from '../lib/format'
import { useQuery } from '../lib/hooks'
import { callLink } from '../lib/share'

interface Client {
  phone: string
  name: string
  bookings: Booking[]
  visits: number
  noShows: number
  spent: number
  last?: Booking
  next?: Booking
  nameTs: string
}

const shortDate = (iso: string) => {
  const d = fromIsoDate(iso)
  const s = d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }).replace(/ de /g, ' ').replace('.', '')
  return d.getFullYear() === new Date().getFullYear() ? s : `${s} ${d.getFullYear()}`
}
const daysSince = (iso: string) => Math.round((Date.now() - fromIsoDate(iso).getTime()) / 86400000)

const waTo = (phone: string, text: string) => `https://wa.me/57${phone.slice(-10)}?text=${encodeURIComponent(text)}`

export default function Clients() {
  const { staff } = useAuth()
  const today = isoDate(new Date())
  const from = isoDate(new Date(Date.now() - 365 * 86400000))
  const to = isoDate(new Date(Date.now() + 60 * 86400000))
  const { data: bookings = [], loading } = useQuery(() => api.staffBookings(from, to), [from, to])
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [sort, setSort] = useState<'recent' | 'visits' | 'spent' | 'away'>('recent')

  const clients = useMemo(() => {
    const map = new Map<string, Client>()
    for (const b of bookings) {
      const key = b.client.phone.slice(-10)
      const c = map.get(key) ?? { phone: key, name: b.client.name, bookings: [], visits: 0, noShows: 0, spent: 0, nameTs: '' }
      c.bookings.push(b)
      if (b.status === 'completada') {
        c.visits++
        c.spent += b.total
        if (!c.last || b.date > c.last.date) c.last = b
      }
      if (b.status === 'no_asistio') c.noShows++
      if (b.status === 'confirmada' && b.date >= today && (!c.next || b.date + b.time < c.next.date + c.next.time)) c.next = b
      // el nombre más reciente gana
      if (b.createdAt >= c.nameTs) {
        c.name = b.client.name
        c.nameTs = b.createdAt
      }
      map.set(key, c)
    }
    return [...map.values()]
  }, [bookings, today])

  const filtered = clients
    .filter((c) => {
      const t = q.trim().toLowerCase()
      return !t || c.name.toLowerCase().includes(t) || c.phone.includes(t.replace(/\D/g, '') || '§')
    })
    .sort((a, b) => {
      if (sort === 'visits') return b.visits - a.visits
      if (sort === 'spent') return b.spent - a.spent
      if (sort === 'away') return (a.last?.date ?? '9999').localeCompare(b.last?.date ?? '9999')
      const ka = a.next?.date ?? a.last?.date ?? ''
      const kb = b.next?.date ?? b.last?.date ?? ''
      return kb.localeCompare(ka)
    })

  return (
    <div className="adm-page">
      <header className="adm-head">
        <div>
          <p className="eyebrow">{staff?.role === 'owner' ? 'Todos los clientes' : 'Tus clientes'}</p>
          <h1 className="serif adm-title">Clientes</h1>
        </div>
        <p className="adm-head__aside">
          {clients.length} {clients.length === 1 ? 'persona' : 'personas'} en el último año
        </p>
      </header>

      <div className="adm-filters">
        <label className="adm-search">
          <SearchIcon />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre o celular" />
        </label>
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Ordenar">
          <option value="recent">Más recientes</option>
          <option value="visits">Más visitas</option>
          <option value="spent">Más gasto</option>
          <option value="away">Hace más tiempo que no vienen</option>
        </select>
      </div>

      {loading && !bookings.length ? (
        <p className="adm-empty">Cargando…</p>
      ) : filtered.length === 0 ? (
        <div className="adm-empty">
          <p className="serif">{q ? 'Nadie con ese nombre.' : 'Todavía no hay clientes.'}</p>
          <p>{q ? 'Prueba con el número de celular.' : 'Aparecen aquí apenas alguien reserva.'}</p>
        </div>
      ) : (
        <ul className="clients">
          {filtered.map((c) => {
            const away = c.last ? daysSince(c.last.date) : null
            const first = c.name.split(' ')[0]
            const isOpen = open === c.phone
            return (
              <li key={c.phone} className={`client ${isOpen ? 'is-open' : ''}`}>
                <button type="button" className="client__row" onClick={() => setOpen(isOpen ? null : c.phone)} aria-expanded={isOpen}>
                  <span className="client__avatar serif">{c.name.charAt(0)}</span>
                  <span className="client__id">
                    <strong>{c.name}</strong>
                    <small className="mono">{c.phone.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3')}</small>
                  </span>
                  <span className="client__stat">
                    <strong>{c.visits}</strong>
                    <small>{c.visits === 1 ? 'visita' : 'visitas'}</small>
                  </span>
                  <span className="client__stat client__stat--wide">
                    <strong className="mono">{money(c.spent)}</strong>
                    <small>gastado</small>
                  </span>
                  <span className="client__when">
                    {c.next ? (
                      <span className="tag tag--gold">
                        Próximo: {shortDate(c.next.date)} · {time12(c.next.time)}
                      </span>
                    ) : c.last ? (
                      <span className={`tag ${away! > 45 ? 'tag--warn' : ''}`}>Hace {away} días</span>
                    ) : (
                      <span className="tag">Sin visitas aún</span>
                    )}
                    {c.noShows > 0 && <span className="tag tag--warn">{c.noShows} sin venir</span>}
                  </span>
                </button>

                {isOpen && (
                  <div className="client__detail">
                    <div className="client__actions">
                      <a className="btn btn--sm btn--wa" href={waTo(c.phone, `Hola ${first}, `)} target="_blank" rel="noreferrer">
                        <WhatsAppIcon size={15} /> Escribir
                      </a>
                      {away !== null && away > 25 && !c.next && (
                        <a
                          className="btn btn--ghost btn--sm"
                          href={waTo(
                            c.phone,
                            `Hola ${first}, ¿cómo vas? Ya va siendo hora del retoque 💈 Aparta tu turno cuando quieras en la app o respóndeme por aquí.`,
                          )}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Invitar a volver
                        </a>
                      )}
                      <a className="btn btn--ghost btn--sm" href={callLink(c.phone)}>
                        <PhoneIcon /> Llamar
                      </a>
                    </div>
                    <table className="history">
                      <thead>
                        <tr>
                          <th>Fecha</th>
                          <th>Servicio</th>
                          <th>Sede</th>
                          <th>Estado</th>
                          <th className="num">Valor</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...c.bookings]
                          .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
                          .map((b) => (
                            <tr key={b.id} className={`history--${b.status}`}>
                              <td className="mono">
                                {shortDate(b.date)} {time12(b.time)}
                              </td>
                              <td>
                                {b.serviceNames.join(' + ')}
                                {b.client.note && <small> — “{b.client.note}”</small>}
                              </td>
                              <td>{getBranch(b.branchId).short}</td>
                              <td>
                                <span className={`status status--${b.status}`}>
                                  {{ confirmada: 'Agendado', completada: 'Atendido', no_asistio: 'No vino', cancelada: 'Cancelado' }[b.status]}
                                </span>
                              </td>
                              <td className="num mono">{money(b.total)}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
