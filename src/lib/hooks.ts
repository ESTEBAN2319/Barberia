import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api'

/**
 * Carga datos de la API y los vuelve a pedir cuando algo cambia
 * (una reserva nueva, un cambio de estado, otra pestaña, tiempo real).
 */
export function useQuery<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T>()
  const [error, setError] = useState<Error | null>(null)
  const [loading, setLoading] = useState(true)
  const fnRef = useRef(fn)
  fnRef.current = fn
  const seq = useRef(0)

  const load = useCallback(() => {
    const id = ++seq.current
    fnRef
      .current()
      .then((d) => {
        if (id === seq.current) {
          setData(d)
          setError(null)
        }
      })
      .catch((e: Error) => id === seq.current && setError(e))
      .finally(() => id === seq.current && setLoading(false))
  }, [])

  useEffect(() => {
    setLoading(true)
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => api.subscribe(load), [load])

  return { data, error, loading, reload: load }
}
