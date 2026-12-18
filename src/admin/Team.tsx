import { useCallback, useState, type FormEvent } from 'react'
import ConfirmDialog from '../components/ConfirmDialog'
import { Navigate } from 'react-router-dom'
import { PlusIcon, XIcon } from '../components/icons'
import { branches, type BranchId } from '../data/salon'
import { api, type Role, type Staff } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useQuery } from '../lib/hooks'

/** Reduce la foto a 320 px y la guarda como texto (data URL) para no depender de un almacenamiento aparte. */
async function resizePhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((ok, fail) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = fail
      i.src = url
    })
    const size = 320
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')!
    const side = Math.min(img.width, img.height)
    ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size)
    return canvas.toDataURL('image/jpeg', 0.82)
  } finally {
    URL.revokeObjectURL(url)
  }
}

function PhotoPicker({ value, onChange, name }: { value?: string; onChange: (v: string | undefined) => void; name: string }) {
  return (
    <label className="photo-pick" title="Cambiar foto">
      {value ? <img src={value} alt="" /> : <span className="serif">{name.charAt(0) || '+'}</span>}
      <input
        type="file"
        accept="image/*"
        onChange={async (e) => {
          const f = e.target.files?.[0]
          if (f) onChange(await resizePhoto(f))
          e.target.value = ''
        }}
      />
      <small>Foto</small>
    </label>
  )
}

function BranchToggles({ value, onChange }: { value: BranchId[]; onChange: (v: BranchId[]) => void }) {
  return (
    <div className="toggles">
      {branches.map((b) => {
        const on = value.includes(b.id)
        return (
          <button
            key={b.id}
            type="button"
            className={`toggle ${on ? 'is-on' : ''}`}
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((x) => x !== b.id) : [...value, b.id])}
          >
            {b.short} <small>{b.city}</small>
          </button>
        )
      })}
    </div>
  )
}

function AddForm({ onDone, onCreated }: { onDone: () => void; onCreated: (email: string) => void }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState<Role>('barber')
  const [branchIds, setBranchIds] = useState<BranchId[]>([])
  const [photo, setPhoto] = useState<string>()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (name.trim().length < 2) return setError('Escribe el nombre.')
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('El correo no es válido.')
    if (password.length < 8) return setError('La contraseña debe tener al menos 8 caracteres.')
    if (role === 'barber' && branchIds.length === 0) return setError('Elige al menos una sede donde trabaja.')
    setBusy(true)
    try {
      await api.addStaff({ name: name.trim(), email: email.trim(), password, role, branches: branchIds, phone: phone.replace(/\D/g, '') || undefined, photo })
      onCreated(email.trim())
      onDone()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="adm-card add-form" onSubmit={submit}>
      <div className="add-form__head">
        <h2 className="serif">Nuevo integrante</h2>
        <button type="button" className="adm-icon-btn" onClick={onDone} aria-label="Cerrar">
          <XIcon />
        </button>
      </div>
      <div className="add-form__grid">
        <PhotoPicker value={photo} onChange={setPhoto} name={name} />
        <div className="add-form__fields">
          <label className="field">
            <span>Nombre</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Como lo verán los clientes" />
          </label>
          <label className="field">
            <span>Celular</span>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="Opcional" />
          </label>
          <label className="field">
            <span>Correo (para entrar)</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" />
          </label>
          <label className="field">
            <span>Contraseña inicial</span>
            <input type="text" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" placeholder="Mínimo 8 caracteres" />
          </label>
        </div>
      </div>
      <div className="field">
        <span>Sedes donde atiende</span>
        <BranchToggles value={branchIds} onChange={setBranchIds} />
      </div>
      <div className="field">
        <span>Permisos</span>
        <div className="toggles">
          <button type="button" className={`toggle ${role === 'barber' ? 'is-on' : ''}`} onClick={() => setRole('barber')}>
            Barbero <small>ve solo su agenda</small>
          </button>
          <button type="button" className={`toggle ${role === 'owner' ? 'is-on' : ''}`} onClick={() => setRole('owner')}>
            Jefe <small>acceso total</small>
          </button>
        </div>
      </div>
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      <div className="add-form__foot">
        <p>
          {api.mode === 'supabase'
            ? 'Le llegará un correo para confirmar su cuenta. Después entra con este correo y la contraseña, y puede cambiarla desde “Mi cuenta”.'
            : 'Entrégale el correo y la contraseña. Podrá cambiarla desde “Mi cuenta”.'}
        </p>
        <button type="submit" className="btn btn--gold" disabled={busy}>
          {busy ? 'Creando…' : 'Crear cuenta'}
        </button>
      </div>
    </form>
  )
}

function MemberCard({ s, isMe }: { s: Staff; isMe: boolean }) {
  const [busy, setBusy] = useState(false)
  const [asking, setAsking] = useState(false)
  const closeAsk = useCallback(() => setAsking(false), [])
  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    try {
      await fn()
    } catch (e) {
      alert(e instanceof Error ? e.message : 'No se pudo guardar.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className={`adm-card staff ${s.active ? '' : 'staff--off'}`}>
      <div className="staff__top">
        <PhotoPicker value={s.photo} name={s.name} onChange={(photo) => run(() => api.updateStaff(s.id, { photo }))} />
        <div className="staff__id">
          <h3 className="serif">
            {s.name} {isMe && <small>(tú)</small>}
          </h3>
          <p className="mono">{s.email}</p>
          <div className="staff__tags">
            <span className={`tag ${s.role === 'owner' ? 'tag--gold' : ''}`}>{s.role === 'owner' ? 'Jefe' : 'Barbero'}</span>
            {!s.active && <span className="tag tag--warn">Desactivado</span>}
          </div>
        </div>
      </div>

      <div className="field">
        <span>Atiende en</span>
        <BranchToggles value={s.branches} onChange={(v) => run(() => api.updateStaff(s.id, { branches: v }))} />
        {s.branches.length === 0 && <small className="staff__hint">No aparece para reservar. {s.role === 'owner' ? 'Actívalo si tú también cortas.' : ''}</small>}
      </div>

      {!isMe && (
        <div className="staff__actions">
          <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => run(() => api.updateStaff(s.id, { active: !s.active }))}>
            {s.active ? 'Desactivar' : 'Reactivar'}
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            disabled={busy}
            onClick={() => run(() => api.updateStaff(s.id, { role: s.role === 'owner' ? 'barber' : 'owner' }))}
          >
            {s.role === 'owner' ? 'Quitar permisos de jefe' : 'Hacer jefe'}
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--sm btn--danger"
            disabled={busy}
            onClick={() => setAsking(true)}
          >
            Eliminar
          </button>
        </div>
      )}

      <ConfirmDialog
        open={asking}
        title={`¿Eliminar a ${s.name}?`}
        confirmLabel="Sí, eliminar"
        cancelLabel="No, dejarlo"
        onConfirm={() => api.removeStaff(s.id)}
        onClose={closeAsk}
        consequence={
          <>
            Se borra su cuenta: ya no podrá entrar ni recibir reservas, y su correo queda libre por si vuelve. Sus turnos pasados se
            conservan sin barbero asignado.
            {s.active && (
              <>
                <br />
                ¿Solo se ausenta un tiempo? Mejor usa <strong>Desactivar</strong>: se puede reactivar después.
              </>
            )}
          </>
        }
      >
        <strong>{s.name}</strong>
        <span className="muted">
          {s.role === 'owner' ? 'Jefe' : 'Barbero'} · {s.email}
        </span>
      </ConfirmDialog>
    </article>
  )
}

export default function Team() {
  const { staff } = useAuth()
  const { data: team = [], loading } = useQuery(() => api.listStaff(), [])
  const [adding, setAdding] = useState(false)
  const [created, setCreated] = useState<string | null>(null)

  if (staff?.role !== 'owner') return <Navigate to="/admin" replace />

  const active = team.filter((t) => t.active).length

  return (
    <div className="adm-page">
      <header className="adm-head">
        <div>
          <p className="eyebrow">Solo el jefe ve esto</p>
          <h1 className="serif adm-title">Equipo</h1>
        </div>
        {!adding && (
          <button type="button" className="btn btn--gold" onClick={() => setAdding(true)}>
            <PlusIcon /> Añadir barbero
          </button>
        )}
      </header>

      <p className="adm-lead">
        {active} {active === 1 ? 'persona activa' : 'personas activas'}. Los barberos solo ven su propia agenda y sus clientes; el jefe ve
        todo. “Desactivar” bloquea el acceso sin borrar el historial.
      </p>

      {created && (
        <p className="adm-notice" role="status">
          {api.mode === 'supabase'
            ? `Cuenta creada. Le enviamos un correo a ${created} para que la confirme; podrá entrar cuando toque el enlace.`
            : `Cuenta creada para ${created}.`}
          <button type="button" className="adm-icon-btn" onClick={() => setCreated(null)} aria-label="Cerrar aviso">
            <XIcon />
          </button>
        </p>
      )}

      {adding && <AddForm onDone={() => setAdding(false)} onCreated={setCreated} />}

      {loading && !team.length ? (
        <p className="adm-empty">Cargando…</p>
      ) : (
        <div className="staff-grid">
          {team.map((s) => (
            <MemberCard key={s.id} s={s} isMe={s.id === staff.id} />
          ))}
        </div>
      )}
    </div>
  )
}
