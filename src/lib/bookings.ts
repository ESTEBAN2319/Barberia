import { useSyncExternalStore } from 'react'
import { api, type Booking } from './api'
import { useQuery } from './hooks'

// El cliente no tiene cuenta: guardamos en su dispositivo los ids de sus
// turnos y los consultamos al servidor cuando hace falta.

const KEY = 'cus.mine.v1'
const listeners = new Set<() => void>()
let cache: string[] | null = null

function read(): string[] {
  if (cache) return cache
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? '[]')
  } catch {
    cache = []
  }
  return cache!
}

export function rememberBooking(id: string) {
  cache = [...read().filter((x) => x !== id), id]
  localStorage.setItem(KEY, JSON.stringify(cache))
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

export const useMyBookingIds = () => useSyncExternalStore(subscribe, read, read)

export function useMyBookings() {
  const ids = useMyBookingIds()
  return useQuery<Booking[]>(() => api.getBookings(ids), [ids.join()])
}
