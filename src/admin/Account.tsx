import { useState, type FormEvent } from 'react'
import { getBranch } from '../data/salon'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'

export default function Account() {
  const { staff, signOut } = useAuth()
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  if (!staff) return null

  async function submit(e: FormEvent) {
    e.preventDefault()
    setMsg(null)
    if (pw.length < 8) return setMsg({ ok: false, text: 'Mínimo 8 caracteres.' })
    if (pw !== pw2) return setMsg({ ok: false, text: 'Las contraseñas no coinciden.' })
    setBusy(true)
    try {
      await api.changePassword(pw)
      setPw('')
      setPw2('')
      setMsg({ ok: true, text: 'Contraseña actualizada.' })
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'No se pudo cambiar.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="adm-page adm-page--narrow">
      <header className="adm-head">
        <div>
          <p className="eyebrow">Mi cuenta</p>
          <h1 className="serif adm-title">{staff.name}</h1>
        </div>
      </header>

      <dl className="adm-card kv">
        <div>
          <dt>Correo</dt>
          <dd className="mono">{staff.email}</dd>
        </div>
        <div>
          <dt>Permisos</dt>
          <dd>{staff.role === 'owner' ? 'Jefe — acceso total' : 'Barbero — tu agenda y tus clientes'}</dd>
        </div>
        <div>
          <dt>Sedes</dt>
          <dd>{staff.branches.length ? staff.branches.map((b) => getBranch(b).name).join(', ') : '—'}</dd>
        </div>
      </dl>

      <form className="adm-card adm-form" onSubmit={submit}>
        <h2 className="serif">Cambiar contraseña</h2>
        <label className="field">
          <span>Nueva contraseña</span>
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
        </label>
        <label className="field">
          <span>Repítela</span>
          <input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />
        </label>
        {msg && <p className={msg.ok ? 'ok-msg' : 'alert'}>{msg.text}</p>}
        <button type="submit" className="btn btn--gold" disabled={busy}>
          Guardar
        </button>
      </form>

      <button type="button" className="btn btn--ghost" onClick={signOut}>
        Cerrar sesión
      </button>
    </div>
  )
}
