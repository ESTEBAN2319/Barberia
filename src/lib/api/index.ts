import { createLocalApi } from './local'
import { createSupabaseApi } from './supabase'
import type { Api } from './types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** Con las variables de Supabase usa el servidor real; sin ellas, el modo demo. */
export const api: Api = url && key ? createSupabaseApi(url, key) : createLocalApi()

export * from './types'
