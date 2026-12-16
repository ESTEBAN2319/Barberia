import { barbers, getBranch, servicesByBranch } from '../data/salon'
import type { Booking } from './bookings'
import { longDate, money, time12, fromIsoDate } from './format'

export function bookingSummary(b: Booking) {
  const branch = getBranch(b.branchId)
  const services = servicesByBranch[b.branchId].filter((s) => b.serviceIds.includes(s.id))
  const barber = barbers.find((x) => x.id === b.barberId)
  return { branch, services, barber }
}

export function whatsappLink(b: Booking) {
  const { branch, services, barber } = bookingSummary(b)
  const lines = [
    `Hola, acabo de reservar en ${branch.name}.`,
    ``,
    `Reserva ${b.code}`,
    `${services.map((s) => s.name).join(' + ')}`,
    `${longDate(fromIsoDate(b.date))}, ${time12(b.time)}`,
    barber ? `Con ${barber.name}` : '',
    `Total: ${money(b.total)}${b.hasQuote ? ' + servicios a cotizar' : ''}`,
    ``,
    `A nombre de ${b.client.name} · ${b.client.phone}`,
    b.client.note ? `Nota: ${b.client.note}` : '',
  ].filter((l, i, arr) => l !== '' || arr[i - 1] !== '')
  return `https://wa.me/${branch.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`
}

export function downloadIcs(b: Booking) {
  const { branch, services } = bookingSummary(b)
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
    `SUMMARY:${services.map((s) => s.name).join(' + ')} — ${branch.name}`,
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
