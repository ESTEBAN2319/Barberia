import { useState, type FormEvent } from 'react'
import FoxMark from '../components/FoxMark'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import Img from '../components/Img'
import { api } from '../lib/api'
import { DEMO_ACCOUNTS } from '../lib/api/local'
import { useAuth } from '../lib/auth'
import './admin.css'

export default function Login() {
  const { staff, ready, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/admin'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (ready && staff) return <Navigate to={from} replace />

  async function submit(e?: FormEvent, creds?: { email: string; password: string }) {
    e?.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await signIn(creds?.email ?? email, creds?.password ?? password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login">
      <Img name="sillon" alt="" className="login__bg" sizes="100vw" priority />
      <div className="login__card">
        <Link to="/" className="adm-brand">
          <FoxMark size={30} />
          <span>
            <span className="serif">Chicago</span> <em className="serif">Utopía</em>
            <small>Panel del equipo</small>
          </span>
        </Link>
        <h1 className="serif">Bienvenido de vuelta.</h1>
        <p className="login__hint">Entra con el correo y la contraseña que te dio el jefe.</p>

        <form onSubmit={submit} className="adm-form">
          <label className="field">
            <span>Correo</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
          </label>
          <label className="field">
            <span>Contraseña</span>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </label>
          {error && (
            <p className="alert" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="btn btn--gold" disabled={busy}>
            {busy ? 'Entrando…' : 'Entrar'}
          </button>
        </form>

        {api.mode === 'demo' && (
          <div className="login__demo">
            <p>Modo demo — entra con una cuenta de prueba:</p>
            <div>
              {DEMO_ACCOUNTS.map((a) => (
                <button key={a.email} type="button" className="btn btn--ghost btn--sm" onClick={() => submit(undefined, a)}>
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
