import { useState, type FormEvent } from 'react'
import { api, type Booking } from '../lib/api'
import { shortName } from '../lib/api/shared'
import { Stars, StarsInput } from './Stars'
import './review.css'

/** El cliente califica un turno atendido: estrellas obligatorias, mensaje opcional. */
export default function ReviewForm({ booking, barberName, done }: { booking: Booking; barberName?: string; done?: number }) {
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState<number | null>(done ?? null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!rating) return setError('Elige de 1 a 5 estrellas.')
    setSending(true)
    setError(null)
    try {
      await api.submitReview(booking.id, rating, comment)
      setSent(rating)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar. Intenta de nuevo.')
    } finally {
      setSending(false)
    }
  }

  if (sent) {
    return (
      <div className="review-form review-form--done" id="calificar">
        <Stars value={sent} size={22} />
        <p className="serif review-form__title">¡Gracias por tu reseña!</p>
        <p className="review-form__hint">Nos ayuda a mejorar y a que otros clientes nos encuentren.</p>
      </div>
    )
  }

  const first = booking.client.name.split(' ')[0]
  return (
    <form className="review-form" id="calificar" onSubmit={submit}>
      <p className="eyebrow">Califica tu visita</p>
      <p className="serif review-form__title">
        ¿Cómo te fue{barberName ? ` con ${barberName}` : ''}, {first}?
      </p>
      <StarsInput value={rating} onChange={setRating} />
      <label className="review-form__field">
        <span>
          Cuéntanos más <small>(opcional)</small>
        </span>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value.slice(0, 500))}
          rows={3}
          placeholder="¿Qué te gustó? ¿Qué podemos mejorar?"
        />
        <small className="review-form__count">{comment.length}/500</small>
      </label>
      {error && (
        <p className="review-form__error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn--gold" disabled={sending || !rating}>
        {sending ? 'Enviando…' : 'Enviar reseña'}
      </button>
      <p className="review-form__hint">Se publica como “{shortName(booking.client.name)}”, nunca con tu celular.</p>
    </form>
  )
}
