import { useSyncExternalStore } from 'react'
import type { BranchId } from '../data/salon'

// Almacenamiento local de citas. Es la única pieza que hay que reemplazar
// cuando conectemos un backend (Supabase / Firebase): misma interfaz,
// otra fuente de datos.

export interface Booking {
  id: string
  code: string
  branchId: BranchId
  barberId: string
  serviceIds: string[]
  date: string // YYYY-MM-DD
  time: string // HH:MM
  duration: number
  total: number
  hasQuote: boolean
  client: { name: string; phone: string; note?: string }
  status: 'confirmada' | 'cancelada'
  createdAt: string
}

const KEY = 'cus.bookings.v1'
const listeners = new Set<() => void>()
let cache: Booking[] | null = null

function read(): Booking[] {
  if (cache) return cache
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? '[]')
  } catch {
    cache = []
  }
  return cache!
}

function write(next: Booking[]) {
  cache = next
  localStorage.setItem(KEY, JSON.stringify(next))
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null
      l()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(l)
    window.removeEventListener('storage', onStorage)
  }
}

export const useBookings = () => useSyncExternalStore(subscribe, read, read)

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const makeCode = () => Array.from({ length: 6 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('')

export function createBooking(data: Omit<Booking, 'id' | 'code' | 'status' | 'createdAt'>): Booking {
  const booking: Booking = {
    ...data,
    id: crypto.randomUUID(),
    code: makeCode(),
    status: 'confirmada',
    createdAt: new Date().toISOString(),
  }
  write([...read(), booking])
  return booking
}

export function cancelBooking(id: string) {
  write(read().map((b) => (b.id === id ? { ...b, status: 'cancelada' } : b)))
}

export const getBooking = (id: string) => read().find((b) => b.id === id)
