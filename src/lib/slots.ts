import type { Branch } from '../data/salon'
import type { Busy } from './api'
import { overlaps, toMin } from './api/shared'

const STEP = 15 // minutos entre turnos posibles

const toHHMM = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

export interface Slot {
  time: string
  available: boolean
}

/**
 * Turnos de un día para una sede y uno o varios barberos.
 * Con "sin preferencia" basta que alguno esté libre.
 */
export function daySlots(opts: { branch: Branch; date: Date; length: number; barberIds: string[]; busy: Busy[]; now?: Date }): Slot[] {
  const { branch, date, length, barberIds, busy } = opts
  const now = opts.now ?? new Date()
  const hours = branch.hours[date.getDay()]
  if (!hours || !barberIds.length) return []

  const open = toMin(hours[0])
  const close = toMin(hours[1])
  const sameDay = date.toDateString() === now.toDateString()
  const nowMin = now.getHours() * 60 + now.getMinutes() + 30 // margen de media hora

  const slots: Slot[] = []
  for (let start = open; start + length <= close; start += STEP) {
    const time = toHHMM(start)
    const past = sameDay && start < nowMin
    const someoneFree = barberIds.some((id) => !busy.some((b) => b.barberId === id && overlaps(b.time, b.duration, time, length)))
    slots.push({ time, available: !past && someoneFree })
  }
  return slots
}
