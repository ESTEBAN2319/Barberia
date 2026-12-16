import type { Branch } from '../data/salon'
import type { Booking } from './bookings'

const STEP = 15 // minutos entre turnos posibles

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}
const toHHMM = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

export interface Slot {
  time: string
  available: boolean
}

/**
 * Turnos de un día para una sede y un barbero (o cualquiera).
 * Un turno está ocupado si se cruza con otra cita del mismo barbero.
 * Con "sin preferencia", basta que algún barbero de la sede esté libre.
 */
export function daySlots(opts: {
  branch: Branch
  date: Date
  length: number
  barberIds: string[]
  bookings: Booking[]
  now?: Date
}): Slot[] {
  const { branch, date, length, barberIds, bookings } = opts
  const now = opts.now ?? new Date()
  const hours = branch.hours[date.getDay()]
  if (!hours) return []

  const open = toMin(hours[0])
  const close = toMin(hours[1])
  const sameDay = date.toDateString() === now.toDateString()
  const nowMin = now.getHours() * 60 + now.getMinutes() + 30 // margen de media hora

  const dayKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  const busy = bookings.filter((b) => b.branchId === branch.id && b.date === dayKey && b.status !== 'cancelada')

  const slots: Slot[] = []
  for (let start = open; start + length <= close; start += STEP) {
    const end = start + length
    const past = sameDay && start < nowMin
    const someoneFree = barberIds.some(
      (id) => !busy.some((b) => b.barberId === id && toMin(b.time) < end && toMin(b.time) + b.duration > start),
    )
    slots.push({ time: toHHMM(start), available: !past && someoneFree })
  }
  return slots
}

/** Primer barbero libre en ese turno (para "sin preferencia"). */
export function pickBarber(barberIds: string[], bookings: Booking[], branchId: string, date: string, time: string, length: number) {
  const start = toMin(time)
  const end = start + length
  return barberIds.find(
    (id) =>
      !bookings.some(
        (b) =>
          b.branchId === branchId &&
          b.date === date &&
          b.barberId === id &&
          b.status !== 'cancelada' &&
          toMin(b.time) < end &&
          toMin(b.time) + b.duration > start,
      ),
  )
}
