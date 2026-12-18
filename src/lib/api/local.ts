// Backend de DEMOSTRACIÓN: todo vive en el navegador (localStorage).
// Sirve para probar la app sin servidor. Las contraseñas se guardan en
// texto plano: NUNCA usar este modo con datos reales.

import { servicesByBranch, type BranchId } from '../../data/salon'
import { isoDate } from '../format'
import { activeStatus, firstFree, makeCode, reviewStats, shortName, uid } from './shared'
import { ApiError, type Api, type Booking, type NewBooking, type NewStaff, type Review, type Staff } from './types'

type StoredStaff = Staff & { password: string }

const K = {
  staff: 'cus.demo.staff',
  bookings: 'cus.demo.bookings',
  session: 'cus.demo.session',
  reviews: 'cus.demo.reviews',
  seeded: 'cus.demo.seeded.v2',
  seededReviews: 'cus.demo.seeded.reviews',
}

export const DEMO_ACCOUNTS = [
  { label: 'Jefe', email: 'jefe@demo.co', password: 'jefe1234' },
  { label: 'Barbero', email: 'owen@demo.co', password: 'barbero123' },
]

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

const read = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
const write = (key: string, value: unknown) => {
  localStorage.setItem(key, JSON.stringify(value))
  emit()
}

const strip = ({ password: _p, ...s }: StoredStaff): Staff => s

function seed() {
  if (localStorage.getItem(K.seeded)) return
  const staff: StoredStaff[] = [
    { id: 'st-jefe', name: 'Jefe', email: 'jefe@demo.co', password: 'jefe1234', role: 'owner', branches: [], active: true },
    { id: 'st-a', name: 'Andrés', email: 'andres@demo.co', password: 'barbero123', role: 'barber', branches: ['chicago'], active: true, photo: '/img/perfil-800.webp' },
    { id: 'st-s', name: 'Santiago', email: 'santiago@demo.co', password: 'barbero123', role: 'barber', branches: ['chicago'], active: true },
    { id: 'st-owen', name: 'Owen', email: 'owen@demo.co', password: 'barbero123', role: 'barber', branches: ['utopia'], active: true },
  ]

  // Unas citas de ejemplo para que la agenda no arranque vacía
  const today = new Date()
  const day = (offset: number) => isoDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset))
  const mk = (barberId: string, branchId: BranchId, d: number, time: string, serviceIds: string[], name: string, phone: string, status: Booking['status'] = 'confirmada'): Booking => {
    const svcs = servicesByBranch[branchId].filter((s) => serviceIds.includes(s.id))
    return {
      id: uid(),
      code: makeCode(),
      branchId,
      barberId,
      serviceIds,
      serviceNames: svcs.map((s) => s.name),
      date: day(d),
      time,
      duration: svcs.reduce((a, s) => a + s.duration, 0),
      total: svcs.reduce((a, s) => a + (s.price ?? 0), 0),
      hasQuote: svcs.some((s) => s.price === null),
      client: { name, phone },
      status,
      createdAt: new Date().toISOString(),
    }
  }
  const bookings: Booking[] = [
    mk('st-a', 'chicago', -7, '10:00', ['c-corte'], 'Camilo Rojas', '3105551234', 'completada'),
    mk('st-a', 'chicago', -3, '16:00', ['c-combo-trio'], 'Camilo Rojas', '3105551234', 'completada'),
    mk('st-a', 'chicago', 0, '11:00', ['c-combo-fresh'], 'Julián Pérez', '3157778899'),
    mk('st-a', 'chicago', 0, '15:30', ['c-corte', 'c-cejas'], 'Mateo Gómez', '3002223344'),
    mk('st-s', 'chicago', 0, '10:00', ['c-combo-oro'], 'Daniel Suárez', '3204445566'),
    mk('st-a', 'chicago', 1, '09:30', ['c-barba-ritual'], 'Camilo Rojas', '3105551234'),
    mk('st-owen', 'utopia', 0, '17:00', ['u-combo-ritual'], 'Sebastián Niño', '3118889900'),
    mk('st-owen', 'utopia', 1, '12:00', ['u-corte'], 'Felipe Ávila', '3016667788'),
    mk('st-owen', 'utopia', -2, '18:00', ['u-corte'], 'Felipe Ávila', '3016667788', 'no_asistio'),
  ]
  localStorage.setItem(K.staff, JSON.stringify(staff))
  localStorage.setItem(K.bookings, JSON.stringify(bookings))
  localStorage.setItem(K.seeded, '1')
}

/** Reseñas de ejemplo (se agregan también a demos ya creadas). */
function seedReviews() {
  if (localStorage.getItem(K.seededReviews)) return
  const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString()
  const r = (barberId: string, branchId: Booking['branchId'], rating: number, author: string, comment: string | null, ago: number): Review => ({
    id: uid(),
    bookingId: uid(),
    barberId,
    barberName: null,
    branchId,
    rating,
    comment,
    author,
    createdAt: daysAgo(ago),
    hidden: false,
  })
  const reviews: Review[] = [
    r('st-a', 'chicago', 5, 'Camilo R.', 'Andrés me explicó qué corte me quedaba según la forma de la cara. Salí otro.', 3),
    r('st-owen', 'utopia', 5, 'Felipe Á.', 'Puntual, buena música y el degradado perfecto. Ya tengo mi barbero.', 6),
    r('st-s', 'chicago', 4, 'Daniel S.', 'Muy buen ritual de barba. El lugar es top, solo tocó esperar unos minutos.', 9),
    r('st-owen', 'utopia', 5, 'Sebastián N.', null, 12),
    r('st-a', 'chicago', 5, 'Julián P.', 'Reservé en un minuto desde el celular y me atendieron a la hora exacta.', 15),
    r('st-s', 'chicago', 5, 'Mateo G.', 'Los mejores en Duitama, sin duda.', 21),
  ]
  localStorage.setItem(K.reviews, JSON.stringify(reviews))
  localStorage.setItem(K.seededReviews, '1')
}

const staffAll = () => read<StoredStaff[]>(K.staff, [])
const reviewsAll = () => read<Review[]>(K.reviews, [])
const withBarberName = (r: Review): Review => ({ ...r, barberName: staffAll().find((s) => s.id === r.barberId)?.name ?? null })
const bookingsAll = () => read<Booking[]>(K.bookings, [])

function current(): StoredStaff | null {
  const id = read<string | null>(K.session, null)
  const s = staffAll().find((x) => x.id === id && x.active)
  return s ?? null
}
function requireStaff() {
  const s = current()
  if (!s) throw new ApiError('Inicia sesión para continuar.', 'auth')
  return s
}
function requireOwner() {
  const s = requireStaff()
  if (s.role !== 'owner') throw new ApiError('Solo el jefe puede hacer esto.', 'forbidden')
  return s
}

const wait = () => new Promise((r) => setTimeout(r, 120))

export function createLocalApi(): Api {
  seed()
  seedReviews()
  window.addEventListener('storage', (e) => {
    if (e.key?.startsWith('cus.demo.')) emit()
  })

  return {
    mode: 'demo',

    async listBarbers() {
      return staffAll()
        .filter((s) => s.active && s.branches.length)
        .map(({ id, name, branches, photo }) => ({ id, name, branches, photo }))
    },

    async busy(branchId, date) {
      return bookingsAll()
        .filter((b) => b.branchId === branchId && b.date === date && activeStatus(b) && b.barberId)
        .map((b) => ({ barberId: b.barberId!, time: b.time, duration: b.duration }))
    },

    async createBooking(input: NewBooking) {
      await wait()
      const all = bookingsAll()
      const busy = all
        .filter((b) => b.branchId === input.branchId && b.date === input.date && activeStatus(b) && b.barberId)
        .map((b) => ({ barberId: b.barberId!, time: b.time, duration: b.duration }))
      const candidates = input.barberId
        ? [input.barberId]
        : staffAll()
            .filter((s) => s.active && s.branches.includes(input.branchId))
            .map((s) => s.id)
      const barberId = firstFree(candidates, busy, input.time, input.duration)
      if (!barberId) throw new ApiError('Ese turno se acaba de ocupar. Elige otra hora.', 'slot_taken')
      const booking: Booking = {
        ...input,
        barberId,
        id: uid(),
        code: makeCode(),
        status: 'confirmada',
        createdAt: new Date().toISOString(),
      }
      write(K.bookings, [...all, booking])
      return booking
    },

    async getBookings(ids) {
      return bookingsAll().filter((b) => ids.includes(b.id))
    },

    async cancelBooking(id) {
      write(
        K.bookings,
        bookingsAll().map((b) => (b.id === id ? { ...b, status: 'cancelada' as const } : b)),
      )
    },

    async publicReviews() {
      const visible = reviewsAll().filter((r) => !r.hidden)
      const reviews = visible
        .map(withBarberName)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 24)
        .map(({ id, branchId, barberName, rating, comment, author, createdAt }) => ({ id, branchId, barberName, rating, comment, author, createdAt }))
      return { reviews, stats: reviewStats(visible) }
    },

    async myReviews(bookingIds) {
      const out: Record<string, number> = {}
      for (const r of reviewsAll()) if (bookingIds.includes(r.bookingId)) out[r.bookingId] = r.rating
      return out
    },

    async submitReview(bookingId, rating, comment) {
      await wait()
      const b = bookingsAll().find((x) => x.id === bookingId)
      if (!b || b.status !== 'completada') throw new ApiError('Solo puedes calificar un turno ya atendido.', 'invalid')
      if (rating < 1 || rating > 5) throw new ApiError('Elige de 1 a 5 estrellas.', 'invalid')
      const all = reviewsAll()
      if (all.some((r) => r.bookingId === bookingId)) throw new ApiError('Ya calificaste este turno. ¡Gracias!', 'invalid')
      const review: Review = {
        id: uid(),
        bookingId,
        barberId: b.barberId,
        barberName: null,
        branchId: b.branchId,
        rating,
        comment: comment?.trim().slice(0, 500) || null,
        author: shortName(b.client.name),
        createdAt: new Date().toISOString(),
        hidden: false,
      }
      write(K.reviews, [...all, review])
    },

    async signIn(email, password) {
      await wait()
      const s = staffAll().find((x) => x.email.toLowerCase() === email.trim().toLowerCase() && x.password === password)
      if (!s) throw new ApiError('Correo o contraseña incorrectos.', 'auth')
      if (!s.active) throw new ApiError('Tu cuenta está desactivada. Habla con el jefe.', 'auth')
      write(K.session, s.id)
      return strip(s)
    },

    async signOut() {
      localStorage.removeItem(K.session)
      emit()
    },

    async me() {
      const s = current()
      return s ? strip(s) : null
    },

    async changePassword(newPassword) {
      const me = requireStaff()
      write(
        K.staff,
        staffAll().map((s) => (s.id === me.id ? { ...s, password: newPassword } : s)),
      )
    },

    async staffBookings(from, to) {
      const me = requireStaff()
      return bookingsAll().filter((b) => b.date >= from && b.date <= to && (me.role === 'owner' || b.barberId === me.id))
    },

    async setStatus(id, status) {
      const me = requireStaff()
      const all = bookingsAll()
      const target = all.find((b) => b.id === id)
      if (!target) throw new ApiError('No existe ese turno.', 'not_found')
      if (me.role !== 'owner' && target.barberId !== me.id) throw new ApiError('Ese turno no es tuyo.', 'forbidden')
      write(
        K.bookings,
        all.map((b) => (b.id === id ? { ...b, status } : b)),
      )
    },

    async staffReviews() {
      const me = requireStaff()
      return reviewsAll()
        .filter((r) => me.role === 'owner' || r.barberId === me.id)
        .map(withBarberName)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    },

    async setReviewHidden(id, hidden) {
      requireOwner()
      write(
        K.reviews,
        reviewsAll().map((r) => (r.id === id ? { ...r, hidden } : r)),
      )
    },

    async listStaff() {
      requireOwner()
      return staffAll().map(strip)
    },

    async addStaff(input: NewStaff) {
      requireOwner()
      await wait()
      const all = staffAll()
      if (all.some((s) => s.email.toLowerCase() === input.email.toLowerCase())) {
        throw new ApiError('Ya existe alguien con ese correo.', 'invalid')
      }
      const s: StoredStaff = { ...input, email: input.email.trim().toLowerCase(), id: uid(), active: true }
      write(K.staff, [...all, s])
      return strip(s)
    },

    async updateStaff(id, patch) {
      const me = requireOwner()
      if (id === me.id && (patch.role === 'barber' || patch.active === false)) {
        throw new ApiError('No puedes quitarte a ti mismo el rol de jefe.', 'invalid')
      }
      write(
        K.staff,
        staffAll().map((s) => (s.id === id ? { ...s, ...patch } : s)),
      )
    },

    async removeStaff(id) {
      const me = requireOwner()
      if (id === me.id) throw new ApiError('No puedes eliminar tu propia cuenta.', 'invalid')
      write(
        K.staff,
        staffAll().filter((s) => s.id !== id),
      )
      write(
        K.bookings,
        bookingsAll().map((b) => (b.barberId === id ? { ...b, barberId: null } : b)),
      )
    },

    subscribe(cb) {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
  }
}

