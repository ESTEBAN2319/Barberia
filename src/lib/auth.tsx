import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, type Staff } from './api'

interface AuthState {
  staff: Staff | null
  ready: boolean
  signIn: (email: string, password: string) => Promise<Staff>
  signOut: () => Promise<void>
  refresh: () => Promise<void>
}

const Ctx = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [staff, setStaff] = useState<Staff | null>(null)
  const [ready, setReady] = useState(false)

  const refresh = useCallback(async () => {
    try {
      setStaff(await api.me())
    } catch {
      setStaff(null)
    } finally {
      setReady(true)
    }
  }, [])

  useEffect(() => {
    refresh()
    return api.subscribe(refresh)
  }, [refresh])

  const value: AuthState = {
    staff,
    ready,
    refresh,
    signIn: async (email, password) => {
      const s = await api.signIn(email, password)
      setStaff(s)
      return s
    },
    signOut: async () => {
      await api.signOut()
      setStaff(null)
    },
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth fuera de AuthProvider')
  return v
}
