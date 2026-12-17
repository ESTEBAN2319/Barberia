import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { branches, getBranch, servicesByBranch, type BranchId } from '../data/salon'
import { api, ApiError } from '../lib/api'
import { rememberBooking } from '../lib/bookings'
import { duration, fromIsoDate, isoDate, longDate, money, time12, weekdayShort } from '../lib/format'
import { useQuery } from '../lib/hooks'
import { daySlots } from '../lib/slots'
import './book.css'

const STEPS = ['Sede', 'Servicios', 'Barbero', 'Fecha y hora', 'Tus datos'] as const
const ANY = 'any'
const DAYS_AHEAD = 21
const PROFILE_KEY = 'cus.client.v1'

function loadProfile() {
  try {
    return JSON.parse(localStorage.getItem(PROFILE_KEY) ?? '{}') as { name?: string; phone?: string }
  } catch {
    return {}
  }
}

export default function Book() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { data: allBarbers = [], loading: loadingBarbers } = useQuery(() => api.listBarbers(), [])

  const presetBranch = branches.find((b) => b.id === params.get('sede'))?.id
  const presetService = params.get('servicio')
  const presetBarber = params.get('barbero')

  const [step, setStep] = useState(presetBranch ? 1 : 0)
  const [branchId, setBranchId] = useState<BranchId | null>(presetBranch ?? null)
  const [serviceIds, setServiceIds] = useState<string[]>(
    presetBranch && presetService && servicesByBranch[presetBranch].some((s) => s.id === presetService) ? [presetService] : [],
  )
  const [barberId, setBarberId] = useState<string | null>(presetBarber)
  const [date, setDate] = useState<string | null>(null)
  const [time, setTime] = useState<string | null>(null)
  const profile = useMemo(loadProfile, [])
  const [name, setName] = useState(profile.name ?? '')
  const [phone, setPhone] = useState(profile.phone ?? '')
  const [note, setNote] = useState('')
  const [touched, setTouched] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const branch = branchId ? getBranch(branchId) : null
  const services = branchId ? servicesByBranch[branchId] : []
  const chosen = services.filter((s) => serviceIds.includes(s.id))
  const totalMin = chosen.reduce((a, s) => a + s.duration, 0)
  const total = chosen.reduce((a, s) => a + (s.price ?? 0), 0)
  const hasQuote = chosen.some((s) => s.price === null)
  const branchBarbers = allBarbers.filter((b) => branchId && b.branches.includes(branchId))
  const candidateIds = barberId === ANY ? branchBarbers.map((b) => b.id) : barberId ? [barberId] : []
  const barberName = barberId === ANY ? 'Sin preferencia' : allBarbers.find((b) => b.id === barberId)?.name

  const { data: busy = [], loading: loadingBusy } = useQuery(
    () => (branchId && date ? api.busy(branchId, date) : Promise.resolve([])),
    [branchId, date],
  )

  const days = useMemo(() => {
    const d = new Date()
    return Array.from({ length: DAYS_AHEAD }, (_, i) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + i))
  }, [])

  const slots = useMemo(() => {
    if (!branch || !date || !candidateIds.length) return []
    return daySlots({ branch, date: fromIsoDate(date), length: totalMin, barberIds: candidateIds, busy })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branch, date, totalMin, candidateIds.join(), busy])

  const groupedSlots = useMemo(() => {
    const g: Record<string, typeof slots> = { Mañana: [], Tarde: [], Noche: [] }
    for (const s of slots) {
      const h = Number(s.time.slice(0, 2))
      g[h < 12 ? 'Mañana' : h < 18 ? 'Tarde' : 'Noche'].push(s)
    }
    return Object.entries(g).filter(([, list]) => list.length)
  }, [slots])

  const phoneDigits = phone.replace(/\D/g, '')
  const phoneOk = /^3\d{9}$/.test(phoneDigits) || /^573\d{9}$/.test(phoneDigits)
  const nameOk = name.trim().length >= 2
  const barberValid = barberId === ANY ? branchBarbers.length > 0 : branchBarbers.some((b) => b.id === barberId)

  const canNext = [!!branchId, chosen.length > 0, barberValid, !!date && !!time, nameOk && phoneOk][step]

  function chooseBranch(id: BranchId) {
    if (id !== branchId) {
      setServiceIds([])
      setBarberId(null)
      setTime(null)
    }
    setBranchId(id)
    setStep(1)
  }

  function toggleService(id: string) {
    setTime(null)
    setServiceIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  function chooseBarber(id: string) {
    setBarberId(id)
    setTime(null)
    setStep(3)
  }

  function next() {
    if (step < STEPS.length - 1 && canNext) setStep(step + 1)
  }

  async function submit(e?: FormEvent) {
    e?.preventDefault()
    setTouched(true)
    setError(null)
    if (!branch || !date || !time || !barberId || !nameOk || !phoneOk || sending) return
    setSending(true)
    try {
      const booking = await api.createBooking({
        branchId: branch.id,
        barberId: barberId === ANY ? null : barberId,
        serviceIds,
        serviceNames: chosen.map((s) => s.name),
        date,
        time,
        duration: totalMin,
        total,
        hasQuote,
        client: { name: name.trim(), phone: phoneDigits.slice(-10), note: note.trim() || undefined },
      })
      localStorage.setItem(PROFILE_KEY, JSON.stringify({ name: name.trim(), phone: phoneDigits }))
      rememberBooking(booking.id)
      navigate(`/turno/${booking.id}`, { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.code === 'slot_taken') {
        setTime(null)
        setStep(3)
      }
      setError(err instanceof Error ? err.message : 'No se pudo reservar. Intenta de nuevo.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="book">
      <div className="wrap book__grid">
        <div className="book__main">
          <ol className="steps" aria-label="Progreso">
            {STEPS.map((label, i) => (
              <li key={label} className={i === step ? 'is-current' : i < step ? 'is-done' : ''}>
                <button type="button" disabled={i > step} onClick={() => setStep(i)}>
                  <span className="steps__n">{i + 1}</span>
                  <span className="steps__label">{label}</span>
                </button>
              </li>
            ))}
          </ol>

          {error && (
            <p className="alert" role="alert">
              {error}
            </p>
          )}

          {step === 0 && (
            <section className="pane">
              <h1 className="serif pane__title">¿En qué sede te atendemos?</h1>
              <div className="choices choices--2">
                {branches.map((b) => (
                  <button key={b.id} type="button" className={`choice choice--branch ${b.id === branchId ? 'is-on' : ''}`} onClick={() => chooseBranch(b.id)}>
                    <img className="choice__logo" src={b.logo} alt="" />
                    <span className="choice__eyebrow">{b.city}</span>
                    <span className="serif choice__big">{b.name}</span>
                    <span className="choice__sub">{b.address}</span>
                    <span className="choice__sub">{b.blurb}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {step === 1 && branch && (
            <section className="pane">
              <h1 className="serif pane__title">¿Qué te hacemos hoy?</h1>
              <p className="pane__hint">Puedes elegir varios. El tiempo y el total se suman solos.</p>
              {[...new Set(services.map((s) => s.category))].map((cat) => (
                <div key={cat} className="svc-group">
                  <h2 className="svc-group__title">{cat}</h2>
                  <div className="svc-list">
                    {services
                      .filter((s) => s.category === cat)
                      .map((s) => {
                        const on = serviceIds.includes(s.id)
                        return (
                          <button key={s.id} type="button" className={`svc ${on ? 'is-on' : ''}`} onClick={() => toggleService(s.id)} aria-pressed={on}>
                            <span className="svc__check" aria-hidden />
                            <span className="svc__body">
                              <span className="svc__name">{s.name}</span>
                              {s.description && <span className="svc__desc">{s.description}</span>}
                            </span>
                            <span className="svc__side">
                              <span className="svc__price">{money(s.price)}</span>
                              <span className="svc__time">{duration(s.duration)}</span>
                            </span>
                          </button>
                        )
                      })}
                  </div>
                </div>
              ))}
            </section>
          )}

          {step === 2 && branch && (
            <section className="pane">
              <h1 className="serif pane__title">¿Con quién?</h1>
              {!loadingBarbers && branchBarbers.length === 0 && (
                <p className="pane__hint">Esta sede todavía no tiene barberos con agenda en línea. Escríbenos por WhatsApp.</p>
              )}
              <div className="choices choices--3">
                {branchBarbers.length > 1 && (
                  <button type="button" className={`choice choice--barber ${barberId === ANY ? 'is-on' : ''}`} onClick={() => chooseBarber(ANY)}>
                    <span className="avatar avatar--any" aria-hidden>
                      ✶
                    </span>
                    <span className="choice__name">Sin preferencia</span>
                    <span className="choice__sub">El primero que esté libre</span>
                  </button>
                )}
                {branchBarbers.map((b) => (
                  <button key={b.id} type="button" className={`choice choice--barber ${barberId === b.id ? 'is-on' : ''}`} onClick={() => chooseBarber(b.id)}>
                    <span className="avatar serif" aria-hidden>
                      {b.photo ? <img src={b.photo} alt="" /> : b.name.charAt(0)}
                    </span>
                    <span className="choice__name">{b.name}</span>
                    <span className="choice__sub">Barbero</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {step === 3 && branch && (
            <section className="pane">
              <h1 className="serif pane__title">¿Cuándo te queda bien?</h1>
              <div className="days" role="listbox" aria-label="Día">
                {days.map((d) => {
                  const key = isoDate(d)
                  const closed = !branch.hours[d.getDay()]
                  const isToday = key === isoDate(new Date())
                  return (
                    <button
                      key={key}
                      type="button"
                      role="option"
                      aria-selected={key === date}
                      disabled={closed}
                      className={`day ${key === date ? 'is-on' : ''}`}
                      onClick={() => {
                        setDate(key)
                        setTime(null)
                      }}
                    >
                      <span className="day__wd">{isToday ? 'hoy' : weekdayShort(d)}</span>
                      <span className="day__n serif">{d.getDate()}</span>
                      <span className="day__m">{d.toLocaleDateString('es-CO', { month: 'short' }).replace('.', '')}</span>
                    </button>
                  )
                })}
              </div>

              {!date && <p className="pane__hint">Elige un día para ver los turnos libres.</p>}
              {date && loadingBusy && <p className="pane__hint">Buscando turnos libres…</p>}
              {date && !loadingBusy && !slots.some((s) => s.available) && (
                <p className="pane__hint">Ese día ya no quedan turnos para {duration(totalMin)}. Prueba otro día.</p>
              )}
              {date &&
                !loadingBusy &&
                groupedSlots.map(([label, list]) => (
                  <div key={label} className="slot-group">
                    <h2 className="svc-group__title">{label}</h2>
                    <div className="slots">
                      {list.map((s) => (
                        <button key={s.time} type="button" disabled={!s.available} className={`slot ${s.time === time ? 'is-on' : ''}`} onClick={() => setTime(s.time)}>
                          {time12(s.time)}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
            </section>
          )}

          {step === 4 && (
            <form className="pane form" onSubmit={submit} noValidate>
              <h1 className="serif pane__title">Último paso</h1>
              <p className="pane__hint">Solo para avisarte si algo cambia. No te vamos a llenar de mensajes.</p>
              <label className="field">
                <span>Nombre</span>
                <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="¿Cómo te llamas?" />
                {touched && !nameOk && <em>Escribe tu nombre.</em>}
              </label>
              <label className="field">
                <span>Celular</span>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="300 000 0000" />
                {touched && !phoneOk && <em>Un celular colombiano de 10 dígitos, empieza por 3.</em>}
              </label>
              <label className="field">
                <span>
                  Nota <small>(opcional)</small>
                </span>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Ej: quiero un degradado bajo, traigo foto de referencia" />
              </label>
              <button type="submit" className="btn btn--gold form__submit">
                Confirmar turno
              </button>
            </form>
          )}
        </div>

        <aside className="summary" aria-label="Resumen">
          <p className="eyebrow">Tu turno</p>
          <dl>
            <div>
              <dt>Sede</dt>
              <dd>{branch ? `${branch.short} · ${branch.city}` : '—'}</dd>
            </div>
            <div>
              <dt>Servicios</dt>
              <dd>
                {chosen.length ? (
                  <ul>
                    {chosen.map((s) => (
                      <li key={s.id}>
                        <span>{s.name}</span>
                        <span className="mono">{money(s.price)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  '—'
                )}
              </dd>
            </div>
            <div>
              <dt>Barbero</dt>
              <dd>{barberName ?? '—'}</dd>
            </div>
            <div>
              <dt>Cuándo</dt>
              <dd>{date ? `${longDate(fromIsoDate(date))}${time ? ` · ${time12(time)}` : ''}` : '—'}</dd>
            </div>
          </dl>
          <div className="summary__total">
            <span>
              Total{totalMin > 0 && <small> · {duration(totalMin)}</small>}
            </span>
            <strong className="mono">
              {money(total)}
              {hasQuote && <small> + cotización</small>}
            </strong>
          </div>
        </aside>
      </div>

      <div className="actionbar">
        <div className="wrap actionbar__inner">
          <div className="actionbar__info">
            {chosen.length > 0 ? (
              <>
                <strong className="mono">{money(total)}</strong>
                <span>
                  {chosen.length} {chosen.length === 1 ? 'servicio' : 'servicios'} · {duration(totalMin)}
                </span>
              </>
            ) : (
              <span>{branch ? branch.name : 'Elige una sede'}</span>
            )}
          </div>
          {step > 0 && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setStep(step - 1)}>
              Atrás
            </button>
          )}
          {step < STEPS.length - 1 ? (
            <button type="button" className="btn btn--gold" disabled={!canNext} onClick={next}>
              Continuar <span className="arrow">→</span>
            </button>
          ) : (
            <button type="button" className="btn btn--gold" disabled={sending} onClick={() => submit()}>
              {sending ? 'Reservando…' : 'Confirmar'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
