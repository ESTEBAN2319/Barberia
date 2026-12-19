import type { Branch } from '../data/salon'
import { time12 } from './format'

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

export const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

/** Hora de pared en Colombia, sin importar la zona horaria del aparato de quien mira. */
function bogotaWallClock(d: Date): Date {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(d)
  const n = (t: string) => Number(parts.find((p) => p.type === t)?.value)
  return new Date(n('year'), n('month') - 1, n('day'), n('hour'), n('minute'))
}

export type OpenStatus = {
  open: boolean
  /** Frase completa: "Abierto hasta las 7:00 p. m." */
  label: string
  /** Palabra corta: "Abierto" / "Cerrado" */
  state: string
  /** El resto de la frase: "hasta las 7:00 p. m.", "abre mañana a las 9:00 a. m." */
  detail: string
}

export function openStatus(branch: Branch, at = new Date()): OpenStatus {
  const now = bogotaWallClock(at)
  const today = branch.hours[now.getDay()]
  const nowMin = now.getHours() * 60 + now.getMinutes()
  if (today && nowMin >= toMin(today[0]) && nowMin < toMin(today[1])) {
    const detail = `hasta las ${time12(today[1])}`
    return { open: true, label: `Abierto ${detail}`, state: 'Abierto', detail }
  }
  if (today && nowMin < toMin(today[0])) {
    const detail = `abre hoy a las ${time12(today[0])}`
    return { open: false, label: `Abre hoy a las ${time12(today[0])}`, state: 'Cerrado', detail }
  }
  for (let i = 1; i <= 7; i++) {
    const next = branch.hours[(now.getDay() + i) % 7]
    if (next) {
      const when = i === 1 ? 'mañana' : `el ${DAY_NAMES[(now.getDay() + i) % 7].toLowerCase()}`
      const detail = `abre ${when} a las ${time12(next[0])}`
      return { open: false, label: `Abre ${when} a las ${time12(next[0])}`, state: 'Cerrado', detail }
    }
  }
  return { open: false, label: 'Cerrado', state: 'Cerrado', detail: '' }
}

/** Agrupa días con el mismo horario: "Lun – Sáb · 9:00 a. m. – 7:00 p. m." */
export function hoursRows(branch: Branch) {
  const order = [1, 2, 3, 4, 5, 6, 0]
  const short = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
  const rows: { days: number[]; range: string }[] = []
  for (const d of order) {
    const h = branch.hours[d]
    const range = h ? `${time12(h[0])} – ${time12(h[1])}` : 'Cerrado'
    const last = rows[rows.length - 1]
    if (last && last.range === range) last.days.push(d)
    else rows.push({ days: [d], range })
  }
  return rows.map((r) => ({
    days: r.days,
    label: r.days.length > 1 ? `${short[r.days[0]]} – ${short[r.days[r.days.length - 1]]}` : short[r.days[0]],
    range: r.range,
  }))
}
