import type { Booking, Busy, PublicReview, ReviewStats } from './types'

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

export const overlaps = (aStart: string, aLen: number, bStart: string, bLen: number) => {
  const a = toMin(aStart)
  const b = toMin(bStart)
  return a < b + bLen && b < a + aLen
}

/** Primer barbero de la lista que está libre en ese rango. */
export function firstFree(candidates: string[], busy: Busy[], time: string, duration: number) {
  return candidates.find((id) => !busy.some((b) => b.barberId === id && overlaps(b.time, b.duration, time, duration)))
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const makeCode = () => Array.from({ length: 6 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('')

export const activeStatus = (b: Pick<Booking, 'status'>) => b.status === 'confirmada' || b.status === 'completada'

/** Id único. crypto.randomUUID solo existe en https o localhost; en la red local (http://192.168…) no. */
export function uid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}


export function reviewStats(list: Pick<PublicReview, 'rating'>[]): ReviewStats {
  const byStar: ReviewStats['byStar'] = [0, 0, 0, 0, 0]
  for (const r of list) byStar[r.rating - 1]++
  const count = list.length
  const average = count ? list.reduce((a, r) => a + r.rating, 0) / count : 0
  return { count, average, byStar }
}

/** "Camilo Rojas Pérez" → "Camilo R." */
export function shortName(full: string): string {
  const [first, second] = full.trim().split(/\s+/)
  return second ? `${first} ${second[0].toUpperCase()}.` : first
}
