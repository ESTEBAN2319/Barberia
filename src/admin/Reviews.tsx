import { useState } from 'react'
import { Stars } from '../components/Stars'
import { getBranch } from '../data/salon'
import { api, type Review } from '../lib/api'
import { reviewStats } from '../lib/api/shared'
import { useAuth } from '../lib/auth'
import { useQuery } from '../lib/hooks'

const dateFmt = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })
const avgText = (n: number) => n.toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export default function Reviews() {
  const { staff } = useAuth()
  const isOwner = staff?.role === 'owner'
  const { data: all = [], loading } = useQuery(() => api.staffReviews(), [])
  const { data: team = [] } = useQuery(() => (isOwner ? api.listStaff() : Promise.resolve([])), [isOwner])
  const [barber, setBarber] = useState('all')
  const [stars, setStars] = useState(0)

  const mine = all.filter((r) => barber === 'all' || r.barberId === barber)
  const list = mine.filter((r) => !stars || r.rating === stars)
  const stats = reviewStats(mine.filter((r) => !r.hidden))
  const hidden = mine.filter((r) => r.hidden).length
  const withText = mine.filter((r) => r.comment).length

  return (
    <div className="adm-page">
      <header className="adm-head">
        <div>
          <p className="eyebrow">{isOwner ? 'Reseñas de clientes' : 'Tus reseñas'}</p>
          <h1 className="serif adm-title">
            {stats.count ? (
              <>
                {avgText(stats.average)} <em>de 5</em>
              </>
            ) : (
              'Reseñas'
            )}
          </h1>
        </div>
        {stats.count > 0 && <Stars value={stats.average} size={26} />}
      </header>

      <div className="adm-stats">
        <div>
          <span>Reseñas</span>
          <strong className="serif">{stats.count}</strong>
        </div>
        <div>
          <span>Con 5 estrellas</span>
          <strong className="serif">{stats.count ? Math.round((stats.byStar[4] / stats.count) * 100) : 0}%</strong>
        </div>
        <div>
          <span>Con mensaje</span>
          <strong className="serif">{withText}</strong>
        </div>
        <div>
          <span>{isOwner ? 'Ocultas' : 'Promedio'}</span>
          <strong className="serif">{isOwner ? hidden : stats.count ? avgText(stats.average) : '—'}</strong>
        </div>
      </div>

      <div className="adm-filters">
        {isOwner && (
          <select value={barber} onChange={(e) => setBarber(e.target.value)} aria-label="Barbero">
            <option value="all">Todo el equipo</option>
            {team.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        )}
        <select value={stars} onChange={(e) => setStars(Number(e.target.value))} aria-label="Estrellas">
          <option value={0}>Todas las estrellas</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} {n === 1 ? 'estrella' : 'estrellas'}
            </option>
          ))}
        </select>
      </div>

      {loading && !all.length ? (
        <p className="adm-empty">Cargando…</p>
      ) : list.length === 0 ? (
        <div className="adm-empty">
          <p className="serif">{all.length ? 'Nada con ese filtro.' : 'Aún no hay reseñas.'}</p>
          <p>
            Después de atender, márcalo como “Atendido” y envíale al cliente el mensaje de WhatsApp “Gracias + pedir reseña”: trae el
            enlace para calificar.
          </p>
        </div>
      ) : (
        <ul className="rlist">
          {list.map((r) => (
            <ReviewItem key={r.id} r={r} isOwner={isOwner} />
          ))}
        </ul>
      )}
    </div>
  )
}

function ReviewItem({ r, isOwner }: { r: Review; isOwner: boolean }) {
  const [busy, setBusy] = useState(false)
  async function toggle() {
    setBusy(true)
    try {
      await api.setReviewHidden(r.id, !r.hidden)
    } catch (e) {
      alert(e instanceof Error ? e.message : 'No se pudo guardar.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <li className={`adm-card rlist__item ${r.hidden ? 'is-hidden' : ''}`}>
      <div className="rlist__top">
        <Stars value={r.rating} size={16} />
        <span className="mono rlist__date">{dateFmt.format(new Date(r.createdAt)).replace('.', '')}</span>
      </div>
      {r.comment ? <p className="rlist__text">“{r.comment}”</p> : <p className="rlist__text rlist__text--bare">Sin mensaje.</p>}
      <div className="rlist__foot">
        <span>
          <strong>{r.author}</strong>
          {r.barberName ? ` · con ${r.barberName}` : ''} · {getBranch(r.branchId).short}
        </span>
        {r.hidden && <span className="tag tag--warn">Oculta en la página</span>}
        {isOwner && (
          <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={toggle}>
            {r.hidden ? 'Mostrar en la página' : 'Ocultar'}
          </button>
        )}
      </div>
    </li>
  )
}
