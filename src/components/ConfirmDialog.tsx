import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import './confirm.css'

interface Props {
  open: boolean
  title: string
  /** Resumen de lo que se va a tocar (turno, persona…). */
  children?: ReactNode
  /** Qué pasa después, en una o dos frases. */
  consequence?: ReactNode
  confirmLabel: string
  cancelLabel?: string
  tone?: 'danger' | 'neutral'
  /** Puede ser async: el botón muestra "Un momento…" y los errores se muestran en el diálogo. */
  onConfirm: () => unknown | Promise<unknown>
  onClose: () => void
}

/** Ventana de confirmación propia (en vez de window.confirm): clara en celular y computador. */
export default function ConfirmDialog({
  open,
  title,
  children,
  consequence,
  confirmLabel,
  cancelLabel = 'No, volver',
  tone = 'danger',
  onConfirm,
  onClose,
}: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const keepRef = useRef<HTMLButtonElement>(null)
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    setError(null)
    setBusy(false)
    // El foco va a "volver": un Enter sin pensar no borra nada.
    keepRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey, true)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null

  async function confirm() {
    setBusy(true)
    setError(null)
    try {
      await onConfirm()
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo completar. Intenta de nuevo.')
      setBusy(false)
    }
  }

  return createPortal(
    <div className="confirm" onClick={busy ? undefined : onClose}>
      <div
        className={`confirm__panel confirm__panel--${tone}`}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="confirm__icon" aria-hidden>
          {tone === 'danger' ? '!' : '?'}
        </div>
        <h2 id={titleId} className="serif confirm__title">
          {title}
        </h2>
        {children && <div className="confirm__summary">{children}</div>}
        {consequence && <p className="confirm__consequence">{consequence}</p>}
        {error && (
          <p className="confirm__error" role="alert">
            {error}
          </p>
        )}
        <div className="confirm__actions">
          <button ref={keepRef} type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </button>
          <button type="button" className={`btn confirm__go confirm__go--${tone}`} onClick={confirm} disabled={busy}>
            {busy ? 'Un momento…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
