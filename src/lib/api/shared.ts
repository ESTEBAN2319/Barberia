import type { Booking, Busy } from './types'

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
