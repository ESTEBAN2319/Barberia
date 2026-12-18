import { useCallback, useEffect, useMemo, useState } from 'react'
import ConfirmDialog from '../components/ConfirmDialog'
import { CheckIcon, ChevronLeft, ChevronRight, PhoneIcon, WhatsAppIcon, XIcon } from '../components/icons'
import { branches, getBranch, type BranchId } from '../data/salon'
import { api, type Booking, type BookingStatus } from '../lib/api'
import { toMin } from '../lib/api/shared'
import { useAuth } from '../lib/auth'
import { duration, fromIsoDate, isoDate, longDate, money, time12, weekdayShort } from '../lib/format'
import { useQuery } from '../lib/hooks'
import { callLink, MESSAGE_LABELS, whatsappCancelled, whatsappToClient, type MessageKind } from '../lib/share'
import Timeline, { type TimelineColumn } from './Timeline'

const VIEW_KEY = 'cus.agenda.view'
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

const STATUS_LABEL: Record<BookingStatus, string> = {
  confirmada: 'Por atender',
  completada: 'Atendido',
  no_asistio: 'No vino',
  cancelada: 'Cancelado',
}

const addDays = (iso: string, n: number) => {
  const d = fromIsoDate(iso)
  return isoDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n))
}
const startOfWeek = (iso: string) => {
  const d = fromIsoDate(iso)
  const dow = (d.getDay() + 6) % 7 // lunes = 0
  return addDays(iso, -dow)
}
const endTime = (b: Booking) => {
  const m = toMin(b.time) + b.duration
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

export default function Agenda() {
  const { staff } = useAuth()
  const isOwner = staff?.role === 'owner'
  const today = isoDate(new Date())
  const [date, setDate] = useState(today)
  const [branchFilter, setBranchFilter] = useState<BranchId | 'all'>('all')
  const [barberFilter, setBarberFilter] = useState<string>('all')
  const [showCancelled, setShowCancelled] = useState(false)
  const [view, setView] = useState<'franja' | 'lista'>(() => (localStorage.getItem(VIEW_KEY) === 'lista' ? 'lista' : 'franja'))
  const [selected, setSelected] = useState<string | null>(null)
  useEffect(() => localStorage.setItem(VIEW_KEY, view), [view])
  useEffect(() => {
    if (!selected) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSelected(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected])

  const weekStart = startOfWeek(date)
  const weekEnd = addDays(weekStart, 6)
  const { data: week = [], loading } = useQuery(() => api.staffBookings(weekStart, weekEnd), [weekStart])
  const { data: team = [] } = useQuery(() => (isOwner ? api.listStaff() : Promise.resolve([])), [isOwner])
  const nameOf = (id: string | null) => (id === staff?.id ? staff?.name : team.find((t) => t.id === id)?.name) ?? 'Sin asignar'

  const visible = useMemo(
    () =>
      week.filter(
        (b) =>
          (branchFilter === 'all' || b.branchId === branchFilter) && (barberFilter === 'all' || b.barberId === barberFilter),
      ),
    [week, branchFilter, barberFilter],
  )
  const day = visible
    .filter((b) => b.date === date && (showCancelled || b.status !== 'cancelada'))
    .sort((a, b) => a.time.localeCompare(b.time))

  const live = day.filter((b) => b.status !== 'cancelada' && b.status !== 'no_asistio')
  const done = day.filter((b) => b.status === 'completada')
  const pending = day.filter((b) => b.status === 'confirmada')
  const earned = done.reduce((a, b) => a + b.total, 0)
  const expected = live.reduce((a, b) => a + b.total, 0)
  const cancelledCount = visible.filter((b) => b.date === date && b.status === 'cancelada').length

  const nowMin = new Date().getHours() * 60 + new Date().getMinutes()
  const nextId = date === today ? pending.find((b) => toMin(b.time) + b.duration > nowMin)?.id : undefined

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

  // Columnas de la franja: el jefe ve a cada barbero; el barbero se ve a sí mismo
  const columns: TimelineColumn[] = useMemo(() => {
    if (!staff) return []
    if (!isOwner) return [{ id: staff.id, name: staff.name, photo: staff.photo }]
    const cols: TimelineColumn[] = team
      .filter(
        (t) =>
          t.active &&
          t.branches.length > 0 &&
          (branchFilter === 'all' || t.branches.includes(branchFilter)) &&
          (barberFilter === 'all' || t.id === barberFilter),
      )
      .map((t) => ({ id: t.id, name: t.name, photo: t.photo }))
    for (const b of day) {
      const id = b.barberId ?? 'none'
      if (!cols.some((c) => c.id === id)) cols.push({ id, name: b.barberId ? nameOf(b.barberId) : 'Sin asignar' })
    }
    return cols
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [staff, isOwner, team, branchFilter, barberFilter, day])

  // Rango de horas: apertura y cierre de las sedes que se están viendo ese día
  const [open, close] = useMemo(() => {
    const ids = branchFilter !== 'all' ? [branchFilter] : isOwner ? branches.map((b) => b.id) : staff?.branches ?? []
    const dow = fromIsoDate(date).getDay()
    let o = Infinity
    let c = -Infinity
    for (const id of ids) {
      const h = getBranch(id).hours[dow]
      if (h) {
        o = Math.min(o, toMin(h[0]))
        c = Math.max(c, toMin(h[1]))
      }
    }
    for (const b of day) {
      o = Math.min(o, toMin(b.time))
      c = Math.max(c, toMin(b.time) + b.duration)
    }
    if (!isFinite(o)) [o, c] = [9 * 60, 19 * 60]
    return [Math.floor(o / 60) * 60, Math.ceil(c / 60) * 60]
  }, [branchFilter, isOwner, staff, date, day])

  const selectedBooking = day.find((b) => b.id === selected)

  return (
    <div className="adm-page">
      <header className="adm-head">
        <div>
          <p className="eyebrow">{isOwner ? 'Agenda general' : 'Tu agenda'}</p>
          <h1 className="serif adm-title">
            {date === today ? 'Hoy' : date === addDays(today, 1) ? 'Mañana' : weekdayShort(fromIsoDate(date))}
            <em>, {longDate(fromIsoDate(date)).split(', ')[1] ?? longDate(fromIsoDate(date))}</em>
          </h1>
        </div>
        <div className="adm-datenav">
          <button type="button" className="adm-icon-btn" onClick={() => setDate(addDays(date, -1))} aria-label="Día anterior">
            <ChevronLeft />
          </button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setDate(today)} disabled={date === today}>
            Hoy
          </button>
          <button type="button" className="adm-icon-btn" onClick={() => setDate(addDays(date, 1))} aria-label="Día siguiente">
            <ChevronRight />
          </button>
          <input type="date" className="adm-date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Ir a fecha" />
        </div>
      </header>

      <div className="adm-week">
        {weekDays.map((d) => {
          const n = visible.filter((b) => b.date === d && b.status !== 'cancelada').length
          return (
            <button key={d} type="button" className={`adm-week__day ${d === date ? 'is-on' : ''} ${d === today ? 'is-today' : ''}`} onClick={() => setDate(d)}>
              <span>{weekdayShort(fromIsoDate(d))}</span>
              <strong className="serif">{fromIsoDate(d).getDate()}</strong>
              <small>{n ? `${n} ${n === 1 ? 'turno' : 'turnos'}` : '—'}</small>
            </button>
          )
        })}
      </div>

      {isOwner && (
        <div className="adm-filters">
          <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value as BranchId | 'all')} aria-label="Sede">
            <option value="all">Todas las sedes</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <select value={barberFilter} onChange={(e) => setBarberFilter(e.target.value)} aria-label="Barbero">
            <option value="all">Todo el equipo</option>
            {team.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
                {!t.active ? ' (inactivo)' : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="adm-stats">
        <div>
          <span>Turnos</span>
          <strong className="serif">{live.length}</strong>
        </div>
        <div>
          <span>Por atender</span>
          <strong className="serif">{pending.length}</strong>
        </div>
        <div>
          <span>Atendidos</span>
          <strong className="serif">{done.length}</strong>
        </div>
        <div>
          <span>Caja del día</span>
          <strong className="serif">{money(earned)}</strong>
          <small>de {money(expected)} esperado</small>
        </div>
      </div>

      <div className="adm-viewbar">
        <div className="seg" role="tablist" aria-label="Vista">
          <button type="button" role="tab" aria-selected={view === 'franja'} className={view === 'franja' ? 'is-on' : ''} onClick={() => setView('franja')}>
            Franja horaria
          </button>
          <button type="button" role="tab" aria-selected={view === 'lista'} className={view === 'lista' ? 'is-on' : ''} onClick={() => setView('lista')}>
            Lista
          </button>
        </div>
        {view === 'franja' && <p className="adm-viewbar__hint">Toca un turno para ver los detalles y escribirle al cliente.</p>}
      </div>

      {loading && !week.length ? (
        <p className="adm-empty">Cargando agenda…</p>
      ) : view === 'franja' ? (
        columns.length === 0 ? (
          <div className="adm-empty">
            <p className="serif">Sin barberos.</p>
            <p>Agrega barberos en Equipo y asígnales una sede.</p>
          </div>
        ) : (
          <Timeline
            bookings={day}
            columns={columns}
            open={open}
            close={close}
            nowMin={date === today ? nowMin : null}
            showBranch={isOwner && branchFilter === 'all'}
            onSelect={setSelected}
          />
        )
      ) : day.length === 0 ? (
        <div className="adm-empty">
          <p className="serif">Día libre.</p>
          <p>No hay turnos para este día{isOwner && barberFilter !== 'all' ? ' con este barbero' : ''}.</p>
        </div>
      ) : (
        <ol className="appts">
          {day.map((b) => (
            <Appointment key={b.id} b={b} isNext={b.id === nextId} barberName={nameOf(b.barberId)} showBarber={isOwner} />
          ))}
        </ol>
      )}

      {selectedBooking && (
        <div className="sheet" role="dialog" aria-modal="true" aria-label="Detalle del turno" onClick={() => setSelected(null)}>
          <div className="sheet__panel" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="adm-icon-btn sheet__close" onClick={() => setSelected(null)} aria-label="Cerrar">
              <XIcon />
            </button>
            <ol className="appts">
              <Appointment
                b={selectedBooking}
                isNext={selectedBooking.id === nextId}
                barberName={nameOf(selectedBooking.barberId)}
                showBarber={isOwner}
              />
            </ol>
          </div>
        </div>
      )}

      {cancelledCount > 0 && (
        <button type="button" className="adm-link" onClick={() => setShowCancelled(!showCancelled)}>
          {showCancelled ? 'Ocultar cancelados' : `Ver ${cancelledCount} cancelado${cancelledCount > 1 ? 's' : ''}`}
        </button>
      )}
    </div>
  )
}

function Appointment({ b, isNext, barberName, showBarber }: { b: Booking; isNext: boolean; barberName: string; showBarber: boolean }) {
  const [busy, setBusy] = useState(false)
  const set = async (status: BookingStatus) => {
    setBusy(true)
    try {
      await api.setStatus(b.id, status)
    } catch (e) {
      alert(e instanceof Error ? e.message : 'No se pudo actualizar.')
    } finally {
      setBusy(false)
    }
  }
  const [asking, setAsking] = useState(false)
  const [notify, setNotify] = useState(true)
  const closeAsk = useCallback(() => setAsking(false), [])
  async function cancelBooking() {
    // WhatsApp se abre antes de esperar al servidor: si no, el navegador lo bloquea como ventana emergente.
    if (notify) window.open(whatsappCancelled(b, barberName), '_blank', 'noopener')
    await api.setStatus(b.id, 'cancelada')
  }
  const kinds: MessageKind[] = b.status === 'completada' ? ['gracias', 'libre'] : ['confirmar', 'recordar', 'reprogramar', 'libre']

  return (
    <li className={`appt appt--${b.status} ${isNext ? 'appt--next' : ''}`}>
      <div className="appt__time">
        <strong className="serif">{time12(b.time).replace(/ /g, '\u00a0')}</strong>
        <small>hasta {time12(endTime(b)).replace(/ /g, '\u00a0')}</small>
        {isNext && <span className="appt__next">Siguiente</span>}
      </div>

      <div className="appt__body">
        <div className="appt__top">
          <h3>{b.client.name}</h3>
          <span className={`status status--${b.status}`}>{STATUS_LABEL[b.status]}</span>
        </div>
        <p className="appt__services">
          {b.serviceNames.join(' + ')} · <span className="mono">{duration(b.duration)}</span> · <span className="mono">{money(b.total)}</span>
          {b.hasQuote && ' + cotización'}
        </p>
        <p className="appt__meta">
          <a href={callLink(b.client.phone)} className="mono">
            {b.client.phone.replace(/(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3')}
          </a>
          {showBarber && <span>✂ {barberName}</span>}
          <span>{getBranch(b.branchId).short}</span>
          <span className="mono">N.º {b.code}</span>
        </p>
        {b.client.note && <p className="appt__note">“{b.client.note}”</p>}

        <div className="appt__actions">
          <details className="wa-menu">
            <summary className="btn btn--sm btn--wa">
              <WhatsAppIcon size={15} /> Escribir
            </summary>
            <div className="wa-menu__list">
              {kinds.map((k) => (
                <a key={k} href={whatsappToClient(k, b, barberName)} target="_blank" rel="noreferrer">
                  {MESSAGE_LABELS[k]}
                </a>
              ))}
            </div>
          </details>
          <a href={callLink(b.client.phone)} className="btn btn--ghost btn--sm">
            <PhoneIcon /> Llamar
          </a>
          {b.status === 'confirmada' && (
            <>
              <button type="button" className="btn btn--sm btn--ok" disabled={busy} onClick={() => set('completada')}>
                <CheckIcon /> Atendido
              </button>
              <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => set('no_asistio')}>
                No vino
              </button>
              <button type="button" className="btn btn--ghost btn--sm btn--danger" disabled={busy} onClick={() => setAsking(true)}>
                <XIcon /> Cancelar
              </button>
            </>
          )}
          {b.status !== 'confirmada' && (
            <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => set('confirmada')}>
              Deshacer
            </button>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={asking}
        title="¿Cancelar este turno?"
        confirmLabel="Sí, cancelar turno"
        cancelLabel="No, mantenerlo"
        onConfirm={cancelBooking}
        onClose={closeAsk}
        consequence="La hora queda libre para que otro cliente la reserve. Si te equivocas, puedes deshacerlo desde la agenda."
      >
        <strong>{b.client.name}</strong>
        <span className="muted">
          {cap(longDate(fromIsoDate(b.date)))} · {time12(b.time)}
        </span>
        <br />
        <span className="muted">
          {b.serviceNames.join(' + ')}
          {showBarber ? ` · con ${barberName}` : ''}
        </span>
        <label className="confirm__check">
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
          Avisarle por WhatsApp que se canceló
        </label>
      </ConfirmDialog>
    </li>
  )
}
