import type React from 'react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Img from '../components/Img'
import { Stars } from '../components/Stars'
import { branches, getBranch, mapsDirectionsUrl, mapsEmbedUrl, mapsPlaceUrl, servicesByBranch, type BranchId, type Service } from '../data/salon'
import { api, type PublicReview, type ReviewStats } from '../lib/api'
import { duration, money } from '../lib/format'
import { useQuery } from '../lib/hooks'
import { hoursRows, openStatus } from '../lib/hours'
import './home.css'

function groupByCategory(list: Service[]) {
  const map = new Map<string, Service[]>()
  for (const s of list) map.set(s.category, [...(map.get(s.category) ?? []), s])
  return [...map.entries()]
}

type ReviewsData = { reviews: PublicReview[]; stats: ReviewStats } | undefined

const avgText = (n: number) => n.toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

function Hero({ reviews }: { reviews: ReviewsData }) {
  const stats = reviews?.stats
  return (
    <section className="hero">
      <div className="hero__media" aria-hidden>
        <Img name="hero" alt="" priority sizes="(max-width: 860px) 100vw, 60vw" />
      </div>
      <div className="wrap hero__grid">
        <div className="hero__copy">
          <p className="eyebrow">Duitama · Cerinza — Boyacá</p>
          <h1 className="hero__title serif">
            El corte que te queda a ti.
            <br />
            <em className="hero__nowrap">No al de la foto.</em>
          </h1>
          <p className="hero__lead">
            Antes de prender la máquina miramos la forma de tu cara, cómo crece tu pelo y cómo te gusta verte. Reserva en un
            minuto en Duitama o Cerinza, sin llamar ni hacer fila.
          </p>
          <div className="hero__actions">
            <Link to="/reservar" className="btn btn--gold">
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
                <span className="board-row__status">
                  <b className={st.open ? 'is-open' : ''}>{st.state}</b>
                  {st.detail && <span>{st.detail}</span>}
                </span>
                <span className="board-row__go" aria-hidden>
                  →
                </span>
              </Link>
            )
          })}
          <div className="hero__stats">
            {stats && stats.count > 0 ? (
              <a href="#resenas" className="hero__stat-link">
                <strong className="serif">
                  {avgText(stats.average)}
                  <span className="hero__star" aria-hidden>
                    ★
                  </span>
                </strong>
                <span>
                  {stats.count} {stats.count === 1 ? 'reseña' : 'reseñas'}
                </span>
              </a>
            ) : (
              <div>
                <strong className="serif">1 min</strong>
                <span>para reservar</span>
              </div>
            )}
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

const GALLERY = [
  { name: 'fade', label: 'Fade', note: 'Degradados limpios' },
  { name: 'barba', label: 'Barba ritual', note: 'Vapor, navaja y aceites' },
  { name: 'estilo', label: 'Clásicos', note: 'Tijera y peine' },
  { name: 'nuca', label: 'Detalle', note: 'Contornos a mano' },
  { name: 'oficio', label: 'Oficio', note: 'Técnica de verdad' },
  { name: 'sillon', label: 'Tu silla', note: 'Sin afán' },
]

function Gallery() {
  return (
    <section className="gallery" aria-label="Nuestro trabajo">
      <div className="wrap gallery__head">
        <p className="eyebrow">El oficio</p>
        <p className="gallery__hint">Desliza →</p>
      </div>
      <div className="gallery__track">
        {GALLERY.map((g, i) => (
          <figure key={g.name} className={`shot shot--${i % 3}`}>
            <Img name={g.name} alt={g.label} sizes="(max-width: 760px) 70vw, 26vw" />
            <figcaption>
              <span className="serif">{g.label}</span>
              <small>{g.note}</small>
            </figcaption>
          </figure>
        ))}
      </div>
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
        <figure className="method__media">
          <Img name="perfil" alt="Corte terminado con barba perfilada" sizes="(max-width: 860px) 100vw, 40vw" />
          <span className="method__corner method__corner--tl" aria-hidden />
          <span className="method__corner method__corner--tr" aria-hidden />
          <span className="method__corner method__corner--bl" aria-hidden />
          <span className="method__corner method__corner--br" aria-hidden />
          <ul className="method__marks" aria-label="Lo que trabajamos en este corte">
            {[
              ['Volumen arriba', 'mark--hair'],
              ['Degradado bajo', 'mark--fade'],
              ['Contorno limpio', 'mark--line'],
              ['Barba perfilada', 'mark--beard'],
            ].map(([t, c], i) => (
              <li key={t} className={`mark ${c}`} style={{ '--i': i } as React.CSSProperties}>
                <span className="mark__dot" aria-hidden />
                <span className="mark__label">{t}</span>
              </li>
            ))}
          </ul>
          <figcaption className="method__caption">
            <span className="method__caption-kicker">Diseñado sobre su rostro</span>
            <span className="serif">Perfil, barba y degradado en un mismo trazo.</span>
          </figcaption>
        </figure>
        <div>
          <p className="eyebrow">Visagismo</p>
          <h2 className="serif section-title">
            No es el corte de moda. <em>Es el tuyo.</em>
          </h2>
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
      </div>
    </section>
  )
}

function Team() {
  const { data: barbers } = useQuery(() => api.listBarbers(), [])
  if (!barbers?.length) return null
  return (
    <section className="team">
      <div className="wrap">
        <p className="eyebrow">El equipo</p>
        <h2 className="serif section-title">Manos que saben</h2>
        <div className="team__grid">
          {barbers.map((b) => (
            <Link key={b.id} to={`/reservar?sede=${b.branches[0]}&barbero=${b.id}`} className="member">
              <div className="member__photo">
                {b.photo ? <img src={b.photo} alt={b.name} loading="lazy" /> : <span className="serif">{b.name.charAt(0)}</span>}
              </div>
              <div className="member__info">
                <span className="serif member__name">{b.name}</span>
                <small>{b.branches.map((id) => getBranch(id).short).join(' · ')}</small>
              </div>
              <span className="member__cta">Reservar →</span>
            </Link>
          ))}
        </div>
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
                <div className="branch__logo">
                  <img src={b.logo} alt={b.name} loading="lazy" />
                  <span className={`chip ${st.open ? 'chip--on' : ''}`}>{st.open ? 'Abierto ahora' : 'Cerrado'}</span>
                </div>
                <div className="branch__body">
                  <span className="branch__city">{b.city}</span>
                  <h3 className="serif branch__name">{b.name}</h3>
                  <p className="branch__blurb">{b.blurb}</p>
                  <p className="branch__addr">
                    {b.address}, {b.city}
                    <a href={mapsPlaceUrl(b)} target="_blank" rel="noreferrer">
                      Ver en Google Maps ↗
                    </a>
                  </p>
                  <div className="branch__map">
                    <iframe
                      title={`Mapa de ${b.name}`}
                      src={mapsEmbedUrl(b)}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      allowFullScreen
                    />
                  </div>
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
                      href={mapsDirectionsUrl(b)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Cómo llegar
                    </a>
                  </div>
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
      <Img name="oficio" alt="" className="closing__bg" sizes="100vw" />
      <div className="wrap closing__inner">
        <h2 className="serif">
          ¿Hoy o mañana? <em>Tú eliges la hora.</em>
        </h2>
        <Link to="/reservar" className="btn btn--gold">
          Reservar turno <span className="arrow">→</span>
        </Link>
      </div>
    </section>
  )
}

const ago = (iso: string) => {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
  if (days < 1) return 'hoy'
  if (days === 1) return 'ayer'
  if (days < 30) return `hace ${days} días`
  const months = Math.floor(days / 30)
  return months === 1 ? 'hace un mes' : `hace ${months} meses`
}

function Reviews({ data }: { data: ReviewsData }) {
  const [all, setAll] = useState(false)
  if (!data) return null
  const { reviews, stats } = data
  const shown = all ? reviews : reviews.slice(0, 6)
  return (
    <section id="resenas" className="reviews">
      <div className="wrap reviews__grid">
        <div className="reviews__summary">
          <p className="eyebrow">Reseñas</p>
          <h2 className="serif section-title">
            Lo dicen <em>ellos.</em>
          </h2>
          {stats.count > 0 ? (
            <>
              <div className="reviews__score">
                <strong className="serif">{avgText(stats.average)}</strong>
                <div>
                  <Stars value={stats.average} size={20} />
                  <span>
                    {stats.count} {stats.count === 1 ? 'reseña' : 'reseñas'} de clientes
                  </span>
                </div>
              </div>
              <ul className="reviews__bars" aria-label="Reparto de calificaciones">
                {[5, 4, 3, 2, 1].map((n) => {
                  const c = stats.byStar[n - 1]
                  return (
                    <li key={n}>
                      <span className="mono">{n}★</span>
                      <span className="reviews__track">
                        <span style={{ width: `${stats.count ? (c / stats.count) * 100 : 0}%` }} />
                      </span>
                      <span className="mono reviews__n">{c}</span>
                    </li>
                  )
                })}
              </ul>
            </>
          ) : (
            <p className="reviews__empty">
              Aún no hay reseñas. Después de tu visita te enviaremos un enlace por WhatsApp para que califiques con estrellas.
            </p>
          )}
          <p className="reviews__how">Solo califican clientes con un turno atendido: cada reseña es de una visita real.</p>
        </div>

        {reviews.length > 0 && (
          <div className="reviews__list">
            <div className="reviews__cards">
              {shown.map((r) => (
                <figure key={r.id} className="rcard">
                  <Stars value={r.rating} size={15} />
                  {r.comment ? (
                    <blockquote className="rcard__text">“{r.comment}”</blockquote>
                  ) : (
                    <p className="rcard__text rcard__text--bare">Calificó su visita con {r.rating} {r.rating === 1 ? 'estrella' : 'estrellas'}.</p>
                  )}
                  <figcaption>
                    <strong>{r.author}</strong>
                    <span>
                      {r.barberName ? `con ${r.barberName} · ` : ''}
                      {getBranch(r.branchId).short} · {ago(r.createdAt)}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
            {reviews.length > 6 && (
              <button type="button" className="btn btn--ghost btn--sm reviews__more" onClick={() => setAll(!all)}>
                {all ? 'Ver menos' : `Ver más reseñas (${reviews.length - 6})`}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

export default function Home() {
  const { data: reviews } = useQuery(() => api.publicReviews(), [])
  return (
    <>
      <Hero reviews={reviews} />
      <Gallery />
      <Menu />
      <Method />
      <Team />
      <Reviews data={reviews} />
      <Branches />
      <Closing />
    </>
  )
}
