import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from '../components/icons'
import { branches, getBranch, servicesByBranch, type BranchId } from '../data/salon'
import { api, type Booking } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fromIsoDate, isoDate, money } from '../lib/format'
import { useQuery } from '../lib/hooks'

type Period = 'semana' | 'mes' | 'año'

const PERIOD_LABEL: Record<Period, string> = { semana: 'Semana', mes: 'Mes', año: 'Año' }
const monthFmt = new Intl.DateTimeFormat('es-CO', { month: 'long' })
const monthShort = new Intl.DateTimeFormat('es-CO', { month: 'short' })
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const ymd = (y: number, m: number, d: number) => isoDate(new Date(y, m, d))

/** Rango [desde, hasta] del período que contiene la fecha ancla. */
function rangeOf(period: Period, anchor: Date): { from: string; to: string } {
  const y = anchor.getFullYear()
  const m = anchor.getMonth()
  if (period === 'año') return { from: ymd(y, 0, 1), to: ymd(y, 11, 31) }
  if (period === 'mes') return { from: ymd(y, m, 1), to: ymd(y, m + 1, 0) }
  const monday = anchor.getDate() - ((anchor.getDay() + 6) % 7)
  return { from: ymd(y, m, monday), to: ymd(y, m, monday + 6) }
}

function shift(period: Period, anchor: Date, n: number): Date {
  const y = anchor.getFullYear()
  const m = anchor.getMonth()
  if (period === 'año') return new Date(y + n, m, 1)
  if (period === 'mes') return new Date(y, m + n, 1)
  return new Date(y, m, anchor.getDate() + 7 * n)
}

function titleOf(period: Period, anchor: Date, from: string, to: string): string {
  if (period === 'año') return String(anchor.getFullYear())
  if (period === 'mes') return `${cap(monthFmt.format(anchor))} ${anchor.getFullYear()}`
  const a = fromIsoDate(from)
  const b = fromIsoDate(to)
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()} al ${b.getDate()} de ${monthFmt.format(b)}`
    : `${a.getDate()} ${monthShort.format(a).replace('.', '')} al ${b.getDate()} ${monthShort.format(b).replace('.', '')}`
}

interface Bucket {
  key: string
  label: string
  long: string
  earned: number
  count: number
}

function buckets(period: Period, from: string, to: string, done: Booking[]): Bucket[] {
  const out: Bucket[] = []
  if (period === 'año') {
    const y = fromIsoDate(from).getFullYear()
    for (let m = 0; m < 12; m++) {
      const d = new Date(y, m, 1)
      out.push({ key: ymd(y, m, 1).slice(0, 7), label: monthShort.format(d).replace('.', ''), long: cap(monthFmt.format(d)), earned: 0, count: 0 })
    }
    for (const b of done) {
      const x = out.find((o) => o.key === b.date.slice(0, 7))
      if (x) {
        x.earned += b.total
        x.count++
      }
    }
    return out
  }
  const start = fromIsoDate(from)
  const days = Math.round((fromIsoDate(to).getTime() - start.getTime()) / 86400000) + 1
  for (let i = 0; i < days; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    const label =
      period === 'semana' ? new Intl.DateTimeFormat('es-CO', { weekday: 'short' }).format(d).replace('.', '') : String(d.getDate())
    const long = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'short' }).format(d).replace('.', '')
    out.push({ key: isoDate(d), label, long: cap(long), earned: 0, count: 0 })
  }
  for (const b of done) {
    const x = out.find((o) => o.key === b.date)
    if (x) {
      x.earned += b.total
      x.count++
    }
  }
  return out
}

/** Redondea el máximo del eje a un número limpio (50 mil, 100 mil, 200 mil…). */
function niceMax(v: number): number {
  if (v <= 0) return 100000
  const pow = 10 ** Math.floor(Math.log10(v))
  for (const step of [1, 2, 2.5, 5, 10]) if (step * pow >= v) return step * pow
  return 10 * pow
}
const compact = (v: number) =>
  v >= 1_000_000 ? `$${(v / 1_000_000).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M` : v >= 1000 ? `$${Math.round(v / 1000)} mil` : `$${v}`

const sum = (list: Booking[]) => list.reduce((s, b) => s + b.total, 0)

export default function Earnings() {
  const { staff } = useAuth()
  const isOwner = staff?.role === 'owner'
  const [period, setPeriod] = useState<Period>('mes')
  const [anchor, setAnchor] = useState(() => new Date())
  const [branchFilter, setBranchFilter] = useState<BranchId | 'all'>('all')
  const [barberFilter, setBarberFilter] = useState('all')
  const [hover, setHover] = useState<number | null>(null)
  const [asTable, setAsTable] = useState(false)

  const today = isoDate(new Date())
  const { from, to } = rangeOf(period, anchor)
  const prev = rangeOf(period, shift(period, anchor, -1))
  const isCurrent = from <= today && today <= to

  // La base de datos ya limita: un barbero solo recibe sus turnos; el jefe, todos.
  const { data: rows = [], loading } = useQuery(() => api.staffBookings(from, to), [from, to])
  const { data: prevRows = [] } = useQuery(() => api.staffBookings(prev.from, prev.to), [prev.from, prev.to])
  const { data: team = [] } = useQuery(() => (isOwner ? api.listStaff() : Promise.resolve([])), [isOwner])
  const nameOf = (id: string | null) => (id === staff?.id ? staff.name : team.find((t) => t.id === id)?.name ?? 'Sin asignar')

  const filter = (list: Booking[]) =>
    list.filter((b) => (branchFilter === 'all' || b.branchId === branchFilter) && (barberFilter === 'all' || b.barberId === barberFilter))
  const visible = filter(rows)
  const done = visible.filter((b) => b.status === 'completada')
  const noShow = visible.filter((b) => b.status === 'no_asistio')
  const coming = visible.filter((b) => b.status === 'confirmada' && b.date >= today)
  const unmarked = visible.filter((b) => b.status === 'confirmada' && b.date < today)
  const earned = sum(done)
  const prevEarned = sum(filter(prevRows).filter((b) => b.status === 'completada'))
  const avg = done.length ? Math.round(earned / done.length) : 0
  const quoted = done.filter((b) => b.hasQuote).length
  const change = prevEarned > 0 ? Math.round(((earned - prevEarned) / prevEarned) * 100) : null

  const chart = useMemo(() => buckets(period, from, to, done), [period, from, to, done])
  const max = niceMax(Math.max(...chart.map((c) => c.earned)))
  const best = chart.reduce<Bucket | null>((a, c) => (c.earned > 0 && (!a || c.earned > a.earned) ? c : a), null)

  const byBarber = useMemo(() => {
    const map = new Map<string, { id: string | null; done: number; earned: number; noShow: number }>()
    for (const b of visible) {
      const k = b.barberId ?? 'none'
      const row = map.get(k) ?? { id: b.barberId, done: 0, earned: 0, noShow: 0 }
      if (b.status === 'completada') {
        row.done++
        row.earned += b.total
      }
      if (b.status === 'no_asistio') row.noShow++
      map.set(k, row)
    }
    return [...map.values()].filter((r) => r.done || r.noShow).sort((a, b) => b.earned - a.earned)
  }, [visible])

  const byService = useMemo(() => {
    const map = new Map<string, { name: string; count: number; earned: number; quote: boolean }>()
    for (const b of done) {
      const single = b.serviceIds.length === 1
      b.serviceIds.forEach((id, i) => {
        // Con un solo servicio vale lo que se cobró en la reserva; con varios, se reparte por el precio del catálogo.
        const catalog = servicesByBranch[b.branchId].find((s) => s.id === id)?.price ?? null
        const price = single && b.total > 0 ? b.total : catalog
        const name = b.serviceNames[i] ?? id
        const row = map.get(name) ?? { name, count: 0, earned: 0, quote: false }
        row.count++
        if (price === null) row.quote = true
        else row.earned += price
        map.set(name, row)
      })
    }
    return [...map.values()].sort((a, b) => b.earned - a.earned || b.count - a.count)
  }, [done])

  const byBranch = branches.map((br) => {
    const list = done.filter((b) => b.branchId === br.id)
    return { branch: br, done: list.length, earned: sum(list) }
  })

  const hovered = hover !== null ? chart[hover] : null

  return (
    <div className="adm-page earn">
      <header className="adm-head">
        <div>
          <p className="eyebrow">{isOwner ? 'Ganancias del negocio' : 'Tus ganancias'}</p>
          <h1 className="serif adm-title">{titleOf(period, anchor, from, to)}</h1>
        </div>
        <div className="adm-datenav">
          <button type="button" className="adm-icon-btn" onClick={() => setAnchor(shift(period, anchor, -1))} aria-label="Período anterior">
            <ChevronLeft />
          </button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setAnchor(new Date())} disabled={isCurrent}>
            Actual
          </button>
          <button type="button" className="adm-icon-btn" onClick={() => setAnchor(shift(period, anchor, 1))} aria-label="Período siguiente">
            <ChevronRight />
          </button>
        </div>
      </header>

      <div className="earn__controls">
        <div className="seg" role="tablist" aria-label="Período">
          {(Object.keys(PERIOD_LABEL) as Period[]).map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={period === p}
              className={period === p ? 'is-on' : ''}
              onClick={() => {
                setPeriod(p)
                setHover(null)
              }}
            >
              {PERIOD_LABEL[p]}
            </button>
          ))}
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
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <section className="earn__hero">
        <div>
          <span className="earn__label">Ganado</span>
          <strong className="serif earn__big">{money(earned)}</strong>
          <p className="earn__sub">
            {done.length} {done.length === 1 ? 'servicio cobrado' : 'servicios cobrados'}
            {change !== null && (
              <span className={`earn__delta ${change >= 0 ? 'is-up' : 'is-down'}`}>
                {change >= 0 ? '▲' : '▼'} {Math.abs(change)}% vs. {period === 'semana' ? 'semana' : period === 'mes' ? 'mes' : 'año'} anterior
              </span>
            )}
          </p>
        </div>
        <dl className="earn__facts">
          <div>
            <dt>Ticket promedio</dt>
            <dd className="mono">{money(avg)}</dd>
          </div>
          <div>
            <dt>Por venir</dt>
            <dd className="mono">
              {money(sum(coming))}
              <small>{coming.length} turnos</small>
            </dd>
          </div>
          <div>
            <dt>No vinieron</dt>
            <dd className="mono">
              {money(sum(noShow))}
              <small>{noShow.length} turnos</small>
            </dd>
          </div>
        </dl>
      </section>

      {unmarked.length > 0 && (
        <p className="earn__warn">
          Hay <strong>{unmarked.length}</strong> {unmarked.length === 1 ? 'turno pasado' : 'turnos pasados'} sin marcar ({money(sum(unmarked))}). Márcalos como
          “Atendido” o “No vino” en la agenda para que cuenten aquí.
        </p>
      )}
      {quoted > 0 && (
        <p className="earn__note">
          {quoted} {quoted === 1 ? 'servicio era' : 'servicios eran'} “a cotizar” y no {quoted === 1 ? 'está sumado' : 'están sumados'}: su precio no queda guardado en la reserva.
        </p>
      )}

      <section className="adm-card earn__chart">
        <div className="earn__chart-head">
          <h2>{period === 'año' ? 'Ganado por mes' : 'Ganado por día'}</h2>
          <button type="button" className="adm-link" onClick={() => setAsTable(!asTable)}>
            {asTable ? 'Ver gráfica' : 'Ver como tabla'}
          </button>
        </div>

        {loading && !rows.length ? (
          <p className="adm-empty">Cargando…</p>
        ) : asTable ? (
          <div className="earn__scroll">
            <table className="history">
              <thead>
                <tr>
                  <th>{period === 'año' ? 'Mes' : 'Día'}</th>
                  <th className="num">Servicios</th>
                  <th className="num">Ganado</th>
                </tr>
              </thead>
              <tbody>
                {chart.map((c) => (
                  <tr key={c.key}>
                    <td>{c.long}</td>
                    <td className="num mono">{c.count}</td>
                    <td className="num mono">{money(c.earned)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className={`bars ${chart.length > 14 ? 'bars--dense' : ''}`} style={{ ['--n' as string]: chart.length }} onMouseLeave={() => setHover(null)}>
            <div className="bars__grid" aria-hidden>
              {[1, 0.5, 0].map((f) => (
                <div key={f} className="bars__line" style={{ bottom: `${f * 100}%` }}>
                  <span>{compact(max * f)}</span>
                </div>
              ))}
            </div>
            <div className="bars__plot">
              {chart.map((c, i) => (
                <button
                  key={c.key}
                  type="button"
                  className={`bars__col ${hover === i ? 'is-hover' : ''} ${c.key === today || c.key === today.slice(0, 7) ? 'is-now' : ''}`}
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  onClick={() => setHover(hover === i ? null : i)}
                  aria-label={`${c.long}: ${money(c.earned)}, ${c.count} servicios`}
                >
                  <span className="bars__bar" style={{ height: `${(c.earned / max) * 100}%` }}>
                    {best?.key === c.key && hover === null && <span className="bars__peak mono">{compact(c.earned)}</span>}
                  </span>
                  <span className="bars__x">{c.label}</span>
                </button>
              ))}
            </div>
            {hovered && (
              <div className="bars__tip" style={{ left: `calc(var(--gutter) + (100% - var(--gutter)) * ${(hover! + 0.5) / chart.length})` }}>
                <strong>{hovered.long}</strong>
                <span className="mono">{money(hovered.earned)}</span>
                <small>
                  {hovered.count} {hovered.count === 1 ? 'servicio' : 'servicios'}
                </small>
              </div>
            )}
          </div>
        )}
      </section>

      <div className="earn__grid">
        {isOwner && barberFilter === 'all' && (
          <section className="adm-card">
            <h2 className="earn__h2">Por barbero</h2>
            {byBarber.length === 0 ? (
              <p className="earn__empty">Sin servicios cobrados en este período.</p>
            ) : (
              <ul className="share">
                {byBarber.map((r) => (
                  <li key={r.id ?? 'none'}>
                    <div className="share__top">
                      <strong>{nameOf(r.id)}</strong>
                      <span className="mono">{money(r.earned)}</span>
                    </div>
                    <div className="share__track" aria-hidden>
                      <span style={{ width: `${earned ? (r.earned / earned) * 100 : 0}%` }} />
                    </div>
                    <small>
                      {r.done} cobrados · ticket {money(r.done ? Math.round(r.earned / r.done) : 0)}
                      {r.noShow ? ` · ${r.noShow} no vinieron` : ''} · {earned ? Math.round((r.earned / earned) * 100) : 0}% del total
                    </small>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {isOwner && branchFilter === 'all' && (
          <section className="adm-card">
            <h2 className="earn__h2">Por sede</h2>
            <ul className="share">
              {byBranch.map((r) => (
                <li key={r.branch.id}>
                  <div className="share__top">
                    <strong>{getBranch(r.branch.id).name}</strong>
                    <span className="mono">{money(r.earned)}</span>
                  </div>
                  <div className="share__track" aria-hidden>
                    <span style={{ width: `${earned ? (r.earned / earned) * 100 : 0}%` }} />
                  </div>
                  <small>
                    {r.done} cobrados · {earned ? Math.round((r.earned / earned) * 100) : 0}% del total
                  </small>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="adm-card">
          <h2 className="earn__h2">Por servicio</h2>
          {byService.length === 0 ? (
            <p className="earn__empty">Sin servicios cobrados en este período.</p>
          ) : (
            <div className="earn__scroll">
              <table className="history">
                <thead>
                  <tr>
                    <th>Servicio</th>
                    <th className="num">Veces</th>
                    <th className="num">Ganado</th>
                  </tr>
                </thead>
                <tbody>
                  {byService.map((s) => (
                    <tr key={s.name}>
                      <td>{s.name}</td>
                      <td className="num mono">{s.count}</td>
                      <td className="num mono">{s.quote && !s.earned ? 'A cotizar' : money(s.earned)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
