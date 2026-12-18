import { useId, useState } from 'react'
import './stars.css'

const PATH = 'M12 2.8l2.75 5.9 6.45.75-4.78 4.4 1.3 6.38L12 17.02l-5.72 3.21 1.3-6.38-4.78-4.4 6.45-.75z'

/** Estrellas de solo lectura. Acepta medias (4,6 → cuatro llenas y una al 60 %). */
export function Stars({ value, size = 16, label }: { value: number; size?: number; label?: string }) {
  const id = useId()
  return (
    <span className="stars" role="img" aria-label={label ?? `${value.toLocaleString('es-CO', { maximumFractionDigits: 1 })} de 5 estrellas`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i))
        return (
          <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden>
            <defs>
              <linearGradient id={`${id}-${i}`}>
                <stop offset={fill} stopColor="currentColor" />
                <stop offset={fill} stopColor="transparent" />
              </linearGradient>
            </defs>
            <path d={PATH} fill={`url(#${id}-${i})`} stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
          </svg>
        )
      })}
    </span>
  )
}

const WORDS = ['', 'Muy mala', 'Mala', 'Normal', 'Buena', '¡Excelente!']

/** Estrellas para elegir: botones grandes, funcionan con dedo, mouse y teclado. */
export function StarsInput({ value, onChange, size = 38 }: { value: number; onChange: (v: number) => void; size?: number }) {
  const [hover, setHover] = useState(0)
  const shown = hover || value
  return (
    <div className="stars-input">
      <div className="stars-input__row" role="radiogroup" aria-label="Calificación" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
            className={n <= shown ? 'is-on' : ''}
            onMouseEnter={() => setHover(n)}
            onClick={() => onChange(n)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onChange(Math.min(5, (value || 0) + 1))
              if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onChange(Math.max(1, (value || 1) - 1))
            }}
          >
            <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
              <path d={PATH} strokeWidth="1.2" strokeLinejoin="round" />
            </svg>
          </button>
        ))}
      </div>
      <span className="stars-input__word" aria-live="polite">
        {WORDS[shown] || 'Toca una estrella'}
      </span>
    </div>
  )
}
