import type { Branch } from '../data/salon'
import { time12 } from './format'

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

export const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

export function openStatus(branch: Branch, now = new Date()): { open: boolean; label: string } {
  const today = branch.hours[now.getDay()]
  const nowMin = now.getHours() * 60 + now.getMinutes()
  if (today && nowMin >= toMin(today[0]) && nowMin < toMin(today[1])) {
    return { open: true, label: `Abierto hasta las ${time12(today[1])}` }
  }
  if (today && nowMin < toMin(today[0])) {
    return { open: false, label: `Abre hoy a las ${time12(today[0])}` }
  }
  for (let i = 1; i <= 7; i++) {
    const next = branch.hours[(now.getDay() + i) % 7]
    if (next) {
      const when = i === 1 ? 'mañana' : `el ${DAY_NAMES[(now.getDay() + i) % 7].toLowerCase()}`
      return { open: false, label: `Abre ${when} a las ${time12(next[0])}` }
    }
  }
  return { open: false, label: 'Cerrado' }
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
