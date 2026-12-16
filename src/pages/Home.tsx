import { useState } from 'react'
import { Link } from 'react-router-dom'
import { branches, servicesByBranch, type BranchId, type Service } from '../data/salon'
import { duration, money } from '../lib/format'
import { hoursRows, openStatus } from '../lib/hours'
import './home.css'

function groupByCategory(list: Service[]) {
  const map = new Map<string, Service[]>()
  for (const s of list) map.set(s.category, [...(map.get(s.category) ?? []), s])
  return [...map.entries()]
}

function Hero() {
  return (
    <section className="hero">
      <div className="wrap hero__grid">
        <div className="hero__copy">
          <p className="eyebrow">Duitama · Cerinza — desde Boyacá</p>
          <h1 className="hero__title serif">
            Tu cara ya tiene
            <br />
            un corte. <em>Nosotros</em>
            <br />
            lo encontramos.
          </h1>
          <p className="hero__lead">
            Barbería con visagismo personalizado: leemos tus facciones antes de tocar la máquina. Reserva tu turno en
            menos de un minuto, sin llamadas ni esperas.
          </p>
          <div className="hero__actions">
            <Link to="/reservar" className="btn btn--brick">
              Reservar turno <span className="arrow">→</span>
            </Link>
            <a href="#servicios" className="btn btn--ghost">
              Ver precios
            </a>
          </div>
        </div>

        <aside className="hero__board" aria-label="Estado de las sedes">
          <p className="eyebrow">Ahora mismo</p>
          {branches.map((b) => {
            const st = openStatus(b)
            return (
              <Link key={b.id} to={`/reservar?sede=${b.id}`} className="board-row">
                <span className={`dot ${st.open ? 'dot--on' : ''}`} aria-hidden />
                <span className="board-row__name">
                  <span className="serif">{b.short}</span>
                  <small>{b.city}</small>
                </span>
                <span className="board-row__status">{st.label}</span>
                <span className="board-row__go" aria-hidden>
                  →
                </span>
              </Link>
            )
          })}
          <div className="hero__stats">
            <div>
              <strong className="serif">5,0</strong>
              <span>en reseñas</span>
            </div>
            <div>
              <strong className="serif">7</strong>
              <span>días a la semana</span>
            </div>
            <div>
              <strong className="serif">2</strong>
              <span>sedes</span>
            </div>
          </div>
        </aside>
      </div>
      <div className="hero__pole pole" aria-hidden />
    </section>
  )
}

function Menu() {
  const [branchId, setBranchId] = useState<BranchId>('chicago')
  const groups = groupByCategory(servicesByBranch[branchId])

  return (
    <section id="servicios" className="menu paper">
      <div className="wrap">
        <header className="menu__head">
          <div>
            <p className="eyebrow">La carta</p>
            <h2 className="serif section-title">Servicios y precios</h2>
          </div>
          <div className="switch" role="tablist" aria-label="Sede">
            {branches.map((b) => (
              <button
                key={b.id}
                role="tab"
                aria-selected={b.id === branchId}
                className={b.id === branchId ? 'is-on' : ''}
                onClick={() => setBranchId(b.id)}
              >
                {b.short}
                <small>{b.city}</small>
              </button>
            ))}
          </div>
        </header>

        <div className="menu__cols">
          {groups.map(([cat, list]) => (
            <div key={cat} className="menu__group">
              <h3 className="menu__cat">
                <span className="serif">{cat}</span>
                <span className="menu__count">{String(list.length).padStart(2, '0')}</span>
              </h3>
              <ul>
                {list.map((s) => (
                  <li key={s.id} className="item">
                    <Link to={`/reservar?sede=${branchId}&servicio=${s.id}`} className="item__link">
                      <span className="item__line">
                        <span className="item__name">{s.name}</span>
                        <span className="item__dots" aria-hidden />
                        <span className="item__price">{money(s.price)}</span>
                      </span>
                      <span className="item__meta">
                        <span>{duration(s.duration)}</span>
                        {s.description && <span className="item__desc">{s.description}</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="menu__note">Toca cualquier servicio para reservarlo directamente.</p>
      </div>
    </section>
  )
}

function Method() {
  const steps = [
    ['Leemos tu rostro', 'Forma de la cara, tipo de cabello, remolinos, cómo te peinas a diario. Cinco minutos de charla antes de empezar.'],
    ['Te proponemos', 'Te decimos qué corte te favorece y por qué. Si traes una referencia, la adaptamos a tus facciones.'],
    ['Lo ejecutamos', 'Técnica, detalle y acabado. Sales con el corte y con la idea clara de cómo mantenerlo.'],
  ]
  return (
    <section className="method">
      <div className="wrap method__grid">
        <div>
          <p className="eyebrow">Visagismo</p>
          <h2 className="serif section-title">
            No es el corte de moda.
            <br />
            <em>Es el tuyo.</em>
          </h2>
        </div>
        <ol className="method__steps">
          {steps.map(([t, d], i) => (
            <li key={t}>
              <span className="method__n">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h3 className="serif">{t}</h3>
                <p>{d}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function Branches() {
  const today = new Date().getDay()
  return (
    <section id="sedes" className="branches paper">
      <div className="wrap">
        <p className="eyebrow">Dónde estamos</p>
        <h2 className="serif section-title">Dos sedes, el mismo oficio</h2>
        <div className="branches__grid">
          {branches.map((b) => {
            const st = openStatus(b)
            return (
              <article key={b.id} className="branch">
                <div className="branch__top">
                  <span className="branch__city">{b.city}</span>
                  <span className={`chip ${st.open ? 'chip--on' : ''}`}>{st.open ? 'Abierto' : 'Cerrado'}</span>
                </div>
                <h3 className="serif branch__name">{b.name}</h3>
                <p className="branch__blurb">{b.blurb}</p>
                <p className="branch__addr">{b.address}</p>
                <dl className="branch__hours">
                  {hoursRows(b).map((r) => (
                    <div key={r.label} className={r.days.includes(today) ? 'is-today' : ''}>
                      <dt>{r.label}</dt>
                      <dd>{r.range}</dd>
                    </div>
                  ))}
                </dl>
                <div className="branch__actions">
                  <Link to={`/reservar?sede=${b.id}`} className="btn btn--ink">
                    Reservar aquí
                  </Link>
                  <a
                    className="btn btn--ghost"
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.mapsQuery)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Cómo llegar
                  </a>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function Closing() {
  return (
    <section className="closing">
      <div className="wrap closing__inner">
        <h2 className="serif">
          ¿Hoy o mañana? <em>Tú eliges la hora.</em>
        </h2>
        <Link to="/reservar" className="btn btn--brick">
          Reservar turno <span className="arrow">→</span>
        </Link>
      </div>
    </section>
  )
}

export default function Home() {
  return (
    <>
      <Hero />
      <Menu />
      <Method />
      <Branches />
      <Closing />
    </>
  )
}
