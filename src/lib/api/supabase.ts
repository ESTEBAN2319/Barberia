import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { BranchId } from '../../data/salon'
import { reviewStats } from './shared'
import { ApiError, type Api, type Booking, type PublicReview, type Review, type Role, type Staff } from './types'

interface BookingRow {
  id: string
  code: string
  branch_id: BranchId
  barber_id: string | null
  service_ids: string[]
  service_names: string[]
  date: string
  time: string
  duration: number
  total: number
  has_quote: boolean
  client_name: string
  client_phone: string
  note: string | null
  status: Booking['status']
  created_at: string
}

interface StaffRow {
  id: string
  name: string
  email: string
  role: Role
  branches: BranchId[]
  phone: string | null
  photo: string | null
  active: boolean
}

const toBooking = (r: BookingRow): Booking => ({
  id: r.id,
  code: r.code,
  branchId: r.branch_id,
  barberId: r.barber_id,
  serviceIds: r.service_ids,
  serviceNames: r.service_names,
  date: r.date,
  time: r.time.slice(0, 5),
  duration: r.duration,
  total: r.total,
  hasQuote: r.has_quote,
  client: { name: r.client_name, phone: r.client_phone, note: r.note ?? undefined },
  status: r.status,
  createdAt: r.created_at,
})

interface ReviewRow {
  id: string
  booking_id: string
  branch_id: BranchId
  barber_id: string | null
  barber_name?: string | null
  staff?: { name: string } | null
  rating: number
  comment: string | null
  author: string
  hidden: boolean
  created_at: string
}

const toPublicReview = (r: ReviewRow): PublicReview => ({
  id: r.id,
  branchId: r.branch_id,
  barberName: r.barber_name ?? r.staff?.name ?? null,
  rating: r.rating,
  comment: r.comment,
  author: r.author,
  createdAt: r.created_at,
})

const toStaff = (r: StaffRow): Staff => ({
  id: r.id,
  name: r.name,
  email: r.email,
  role: r.role,
  branches: r.branches,
  phone: r.phone ?? undefined,
  photo: r.photo ?? undefined,
  active: r.active,
})

function fail(error: { message: string } | null): never {
  const msg = error?.message ?? ''
  if (msg.includes('slot_taken')) throw new ApiError('Ese turno se acaba de ocupar. Elige otra hora.', 'slot_taken')
  if (msg.includes('datos_invalidos')) throw new ApiError('Revisa tu nombre y celular.', 'invalid')
  if (msg.includes('fecha_invalida')) throw new ApiError('Esa fecha no está disponible.', 'invalid')
  if (msg.includes('Invalid login')) throw new ApiError('Correo o contraseña incorrectos.', 'auth')
  if (msg.includes('Could not find the function') || msg.includes('does not exist'))
    throw new ApiError('Falta actualizar la base de datos: corre supabase/actualizacion-1.sql en el SQL Editor de Supabase.', 'unknown')
  if (msg.includes('no_calificable')) throw new ApiError('Solo puedes calificar un turno ya atendido (hasta 30 días después).', 'invalid')
  if (msg.includes('ya_calificado')) throw new ApiError('Ya calificaste este turno. ¡Gracias!', 'invalid')
  if (msg.includes('Email not confirmed'))
    throw new ApiError('Tu correo aún no está confirmado. Abre el correo que te llegó (revisa también spam) y toca el enlace.', 'auth')
  if (/rate limit|too many/i.test(msg))
    throw new ApiError(
      'Supabase no deja enviar más correos de confirmación por ahora (su correo de prueba manda muy pocos por hora). Espera una hora o configura un correo propio en Supabase.',
      'rate_limit',
    )
  if (msg.includes('already registered')) throw new ApiError('Ya existe una cuenta con ese correo.', 'invalid')
  if (msg.includes('permission denied'))
    throw new ApiError('La base de datos no tiene los permisos del panel. Corre de nuevo supabase/schema.sql en el SQL Editor.', 'forbidden')
  if (msg.includes('row-level security')) throw new ApiError('No tienes permiso para hacer esto.', 'forbidden')
  throw new ApiError(msg || 'Algo salió mal. Intenta de nuevo.')
}

export function createSupabaseApi(url: string, key: string): Api {
  const sb: SupabaseClient = createClient(url, key)
  const listeners = new Set<() => void>()
  const emit = () => listeners.forEach((l) => l())

  sb.auth.onAuthStateChange(() => emit())
  sb.channel('bookings-changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => emit())
    .subscribe()

  async function myStaff(): Promise<Staff | null> {
    const { data: auth } = await sb.auth.getUser()
    if (!auth.user) return null
    const { data, error } = await sb.from('staff').select('*').eq('id', auth.user.id).maybeSingle()
    if (error) fail(error)
    return data && data.active ? toStaff(data as StaffRow) : null
  }

  return {
    mode: 'supabase',

    async listBarbers() {
      const { data, error } = await sb.rpc('public_barbers')
      if (error) fail(error)
      return (data as StaffRow[]).map((r) => ({ id: r.id, name: r.name, branches: r.branches, photo: r.photo ?? undefined }))
    },

    async busy(branchId, date) {
      const { data, error } = await sb.rpc('busy_slots', { p_branch: branchId, p_date: date })
      if (error) fail(error)
      return (data as { barber_id: string; time: string; duration: number }[]).map((r) => ({
        barberId: r.barber_id,
        time: r.time.slice(0, 5),
        duration: r.duration,
      }))
    },

    async createBooking(input) {
      const { data, error } = await sb.rpc('create_booking', {
        p_branch: input.branchId,
        p_barber: input.barberId,
        p_service_ids: input.serviceIds,
        p_service_names: input.serviceNames,
        p_date: input.date,
        p_time: input.time,
        p_duration: input.duration,
        p_total: input.total,
        p_has_quote: input.hasQuote,
        p_name: input.client.name,
        p_phone: input.client.phone,
        p_note: input.client.note ?? '',
      })
      if (error) fail(error)
      emit()
      return toBooking(data as BookingRow)
    },

    async getBookings(ids) {
      if (!ids.length) return []
      const { data, error } = await sb.rpc('get_bookings', { p_ids: ids })
      if (error) fail(error)
      return (data as BookingRow[]).map(toBooking)
    },

    async cancelBooking(id) {
      const { error } = await sb.rpc('cancel_booking', { p_id: id })
      if (error) fail(error)
      emit()
    },

    async publicReviews() {
      const [list, stats] = await Promise.all([sb.rpc('public_reviews', { p_limit: 24 }), sb.rpc('review_stats')])
      if (list.error) fail(list.error)
      if (stats.error) fail(stats.error)
      const counts = (stats.data as { rating: number; total: number }[]).flatMap((r) => Array.from({ length: Number(r.total) }, () => ({ rating: r.rating })))
      return { reviews: (list.data as ReviewRow[]).map(toPublicReview), stats: reviewStats(counts) }
    },

    async myReviews(bookingIds) {
      if (!bookingIds.length) return {}
      const { data, error } = await sb.rpc('my_reviews', { p_ids: bookingIds })
      if (error) fail(error)
      return Object.fromEntries((data as { booking_id: string; rating: number }[]).map((r) => [r.booking_id, r.rating]))
    },

    async submitReview(bookingId, rating, comment) {
      const { error } = await sb.rpc('submit_review', { p_booking: bookingId, p_rating: rating, p_comment: comment ?? '' })
      if (error) fail(error)
      emit()
    },

    async signIn(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password })
      if (error) fail(error)
      const me = await myStaff()
      if (!me) {
        await sb.auth.signOut()
        throw new ApiError('Esta cuenta no tiene acceso al panel. Habla con el jefe.', 'auth')
      }
      return me
    },

    async signOut() {
      await sb.auth.signOut()
    },

    me: myStaff,

    async changePassword(newPassword) {
      const { error } = await sb.auth.updateUser({ password: newPassword })
      if (error) fail(error)
    },

    async staffBookings(from, to) {
      const { data, error } = await sb
        .from('bookings')
        .select('*')
        .gte('date', from)
        .lte('date', to)
        .order('date')
        .order('time')
      if (error) fail(error)
      return (data as BookingRow[]).map(toBooking)
    },

    async setStatus(id, status) {
      const { error } = await sb.from('bookings').update({ status }).eq('id', id)
      if (error) fail(error)
      emit()
    },

    async staffReviews() {
      const { data, error } = await sb.from('reviews').select('*, staff(name)').order('created_at', { ascending: false })
      if (error) fail(error)
      return (data as ReviewRow[]).map(
        (r): Review => ({ ...toPublicReview(r), bookingId: r.booking_id, barberId: r.barber_id, hidden: r.hidden }),
      )
    },

    async setReviewHidden(id, hidden) {
      const { error } = await sb.from('reviews').update({ hidden }).eq('id', id)
      if (error) fail(error)
      emit()
    },

    async listStaff() {
      const { data, error } = await sb.from('staff').select('*').order('created_at')
      if (error) fail(error)
      return (data as StaffRow[]).map(toStaff)
    },

    async addStaff(input) {
      // Cliente aparte que no guarda sesión: así el jefe no pierde la suya al crear la cuenta.
      const temp = createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false, storageKey: 'cus-temp-signup' },
      })
      // Supabase le envía al barbero un correo para confirmar; el enlace lo trae al ingreso del panel.
      const { data: signUp, error: e1 } = await temp.auth.signUp({
        email: input.email.trim(),
        password: input.password,
        options: { emailRedirectTo: `${window.location.origin}/admin/ingresar` },
      })
      if (e1) fail(e1)
      if (!signUp.user) throw new ApiError('No se pudo crear la cuenta.')
      // Con confirmación activa, un correo ya registrado vuelve sin identidades en lugar de dar error.
      if (signUp.user.identities?.length === 0) throw new ApiError('Ya existe una cuenta con ese correo.', 'invalid')
      const row = {
        id: signUp.user.id,
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        role: input.role,
        branches: input.branches,
        phone: input.phone || null,
        photo: input.photo || null,
      }
      const { data, error } = await sb.from('staff').insert(row).select().single()
      if (error) fail(error)
      emit()
      return toStaff(data as StaffRow)
    },

    async updateStaff(id, patch) {
      const { error } = await sb.from('staff').update(patch).eq('id', id)
      if (error) fail(error)
      emit()
    },

    async removeStaff(id) {
      // Borra también la cuenta de acceso: así el correo queda libre para volver a usarse.
      const { error } = await sb.rpc('delete_staff', { p_id: id })
      if (error) fail(error)
      emit()
    },

    subscribe(cb) {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
  }
}
