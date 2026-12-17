import type { BranchId } from '../../data/salon'

export type Role = 'owner' | 'barber'
export type BookingStatus = 'confirmada' | 'cancelada' | 'completada' | 'no_asistio'

/** Persona del equipo (barbero o jefe). */
export interface Staff {
  id: string
  name: string
  email: string
  role: Role
  branches: BranchId[]
  phone?: string
  photo?: string
  active: boolean
}

/** Lo que ve el público de un barbero. */
export interface PublicBarber {
  id: string
  name: string
  branches: BranchId[]
  photo?: string
}

export interface Booking {
  id: string
  code: string
  branchId: BranchId
  barberId: string | null
  serviceIds: string[]
  serviceNames: string[]
  date: string // YYYY-MM-DD
  time: string // HH:MM
  duration: number
  total: number
  hasQuote: boolean
  client: { name: string; phone: string; note?: string }
  status: BookingStatus
  createdAt: string
}

export interface Busy {
  barberId: string
  time: string
  duration: number
}

export interface NewBooking {
  branchId: BranchId
  /** null = sin preferencia: el servidor asigna el primero libre */
  barberId: string | null
  serviceIds: string[]
  serviceNames: string[]
  date: string
  time: string
  duration: number
  total: number
  hasQuote: boolean
  client: { name: string; phone: string; note?: string }
}

export interface NewStaff {
  name: string
  email: string
  password: string
  role: Role
  branches: BranchId[]
  phone?: string
  photo?: string
}

export class ApiError extends Error {
  constructor(
    message: string,
    public code: 'slot_taken' | 'auth' | 'forbidden' | 'not_found' | 'invalid' | 'unknown' = 'unknown',
  ) {
    super(message)
  }
}

export interface Api {
  mode: 'demo' | 'supabase'

  // Público
  listBarbers(): Promise<PublicBarber[]>
  busy(branchId: BranchId, date: string): Promise<Busy[]>
  createBooking(input: NewBooking): Promise<Booking>
  getBookings(ids: string[]): Promise<Booking[]>
  cancelBooking(id: string): Promise<void>

  // Sesión del equipo
  signIn(email: string, password: string): Promise<Staff>
  signOut(): Promise<void>
  me(): Promise<Staff | null>
  changePassword(newPassword: string): Promise<void>

  // Equipo (RLS: el barbero ve lo suyo, el jefe ve todo)
  staffBookings(from: string, to: string): Promise<Booking[]>
  setStatus(id: string, status: BookingStatus): Promise<void>

  // Solo jefe
  listStaff(): Promise<Staff[]>
  addStaff(input: NewStaff): Promise<Staff>
  updateStaff(id: string, patch: Partial<Omit<Staff, 'id' | 'email'>>): Promise<void>
  removeStaff(id: string): Promise<void>

  /** Avisa cuando cambian datos (para refrescar pantallas). Devuelve función para dejar de escuchar. */
  subscribe(cb: () => void): () => void
}
