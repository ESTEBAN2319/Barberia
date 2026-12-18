import { getBranch } from '../data/salon'
import type { Booking } from './api'
import { fromIsoDate, longDate, money, time12 } from './format'

const wa = (phone: string, text: string) => {
  const digits = phone.replace(/\D/g, '')
  const intl = digits.length === 10 ? `57${digits}` : digits
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`
}

/** Cliente → barbería: comprobante de la reserva. */
export function whatsappToShop(b: Booking, barberName?: string) {
  const branch = getBranch(b.branchId)
  const lines = [
    `Hola, acabo de reservar en ${branch.name}.`,
    '',
    `Reserva ${b.code}`,
    b.serviceNames.join(' + '),
    `${longDate(fromIsoDate(b.date))}, ${time12(b.time)}`,
    barberName ? `Con ${barberName}` : null,
    `Total: ${money(b.total)}${b.hasQuote ? ' + servicios a cotizar' : ''}`,
    '',
    `A nombre de ${b.client.name} · ${b.client.phone}`,
    b.client.note ? `Nota: ${b.client.note}` : null,
  ].filter((l) => l !== null)
  return wa(branch.whatsapp, lines.join('\n'))
}

/** Barbero → cliente: mensajes listos para enviar. */
export type MessageKind = 'confirmar' | 'recordar' | 'reprogramar' | 'gracias' | 'libre'

export const MESSAGE_LABELS: Record<MessageKind, string> = {
  confirmar: 'Confirmar turno',
  recordar: 'Recordatorio',
  reprogramar: 'Proponer otra hora',
  gracias: 'Gracias + pedir reseña',
  libre: 'Mensaje libre',
}

export function whatsappToClient(kind: MessageKind, b: Booking, barberName?: string) {
  const branch = getBranch(b.branchId)
  const first = b.client.name.split(' ')[0]
  const when = `${longDate(fromIsoDate(b.date))} a las ${time12(b.time)}`
  const sign = barberName ? `\n— ${barberName}, ${branch.name}` : `\n— ${branch.name}`
  const text: Record<MessageKind, string> = {
    confirmar: `Hola ${first}, te confirmo tu turno el ${when} en ${branch.address}, ${branch.city}. ¡Te espero!${sign}`,
    recordar: `Hola ${first}, te recuerdo tu turno del ${when}; si no puedes llegar, avísame por aquí.${sign}`,
    reprogramar: `Hola ${first}, tuve un imprevisto con tu turno del ${when}: ¿te sirve moverlo a otra hora? Dime qué horario te queda bien.${sign}`,
    gracias: `Gracias por venir, ${first}. ¿Nos regalas 30 segundos para calificar tu visita? ${window.location.origin}/turno/${b.id}#calificar\nCuando quieras repetir, aparta tu turno en la app. ¡Nos vemos!${sign}`,
    libre: `Hola ${first}, `,
  }
  return wa(b.client.phone, text[kind])
}

/** Barbero → cliente: aviso de que su turno se canceló, con enlace para elegir otra hora. */
export function whatsappCancelled(b: Booking, barberName?: string) {
  const branch = getBranch(b.branchId)
  const first = b.client.name.split(' ')[0]
  const when = `${longDate(fromIsoDate(b.date))} a las ${time12(b.time)}`
  const sign = barberName ? `\n— ${barberName}, ${branch.name}` : `\n— ${branch.name}`
  const link = `${window.location.origin}/reservar?sede=${branch.id}`
  return wa(
    b.client.phone,
    `Hola ${first}, te escribo para avisarte que tu turno del ${when} quedó cancelado. Disculpa la molestia. Si quieres, aparta otra hora aquí: ${link}${sign}`,
  )
}

export const callLink = (phone: string) => `tel:+57${phone.replace(/\D/g, '').slice(-10)}`

export function downloadIcs(b: Booking) {
  const branch = getBranch(b.branchId)
  const [y, m, d] = b.date.split('-').map(Number)
  const [hh, mm] = b.time.split(':').map(Number)
  const start = new Date(y, m - 1, d, hh, mm)
  const end = new Date(start.getTime() + b.duration * 60000)
  const stamp = (x: Date) => x.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Chicago Utopia Studio//Reservas//ES',
    'BEGIN:VEVENT',
    `UID:${b.id}@chicagoutopia`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${b.serviceNames.join(' + ')} — ${branch.name}`,
    `LOCATION:${branch.address}\\, ${branch.city}`,
    `DESCRIPTION:Reserva ${b.code}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT1H',
    'ACTION:DISPLAY',
    'DESCRIPTION:Tu turno es en una hora',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `turno-${b.code}.ics`
  a.click()
  URL.revokeObjectURL(url)
}
