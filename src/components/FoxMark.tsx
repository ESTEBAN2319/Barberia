import { useId } from 'react'

/** Emblema de la marca: la cabeza de zorro dorada de los logos de Chicago y Utopía, en vector. */
export default function FoxMark({ size = 34, className }: { size?: number; className?: string }) {
  const shine = useId()
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" aria-hidden focusable="false">
      <defs>
        <linearGradient id={shine} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff2c4" stopOpacity=".55" />
          <stop offset=".45" stopColor="#fff2c4" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points="5,2 11,33 21,23" fill="#f0d896" />
      <polygon points="5,2 21,23 25,21" fill="#7d5f22" />
      <polygon points="59,2 53,33 43,23" fill="#cfa954" />
      <polygon points="59,2 43,23 39,21" fill="#5c4519" />
      <polygon points="21,23 25,21 32,26 39,21 43,23 32,35" fill="#e8ca7c" />
      <polygon points="11,33 21,23 32,35 32,61" fill="#d4ae5c" />
      <polygon points="53,33 43,23 32,35 32,61" fill="#a7802f" />
      <polygon points="11,33 32,61 19,44" fill="#b8923f" />
      <polygon points="53,33 32,61 45,44" fill="#765a20" />
      <polygon points="21,33 28,36.5 23,36.5" fill="#0b0b0b" />
      <polygon points="43,33 36,36.5 41,36.5" fill="#0b0b0b" />
      <polygon points="5,2 11,33 32,61 53,33 59,2 39,21 32,26 25,21" fill={`url(#${shine})`} />
    </svg>
  )
}
