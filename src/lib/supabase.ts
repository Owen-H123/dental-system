import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

const isValidUrl = (url: string): boolean => {
  if (!url) return false
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

let supabaseInstance: any = null

if (isValidUrl(SUPABASE_URL) && SUPABASE_ANON_KEY) {
  try {
    supabaseInstance = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  } catch (e) {
    console.error('Error inicializando cliente de Supabase:', e)
  }
}

if (!supabaseInstance) {
  console.warn('⚠️ Supabase no está configurado. Usando fallback seguro para evitar caída del sistema.')
  
  // Proxy seguro que intercepta las llamadas para que la UI no se rompa (pantalla blanca).
  // Cualquier método encadenado (select, eq, gte, limit, in, ...) devuelve la misma
  // cadena; al hacer await se resuelve con datos vacíos.
  const emptyResult = { data: [], error: null, count: 0 }
  const makeChain = (): any => new Proxy(() => {}, {
    get(_, prop) {
      if (prop === 'then') {
        return (resolve: any) => resolve(emptyResult)
      }
      if (prop === 'single') {
        return async () => ({ data: null, error: null })
      }
      return makeChain()
    },
    apply() { return makeChain() },
  })

  supabaseInstance = new Proxy({} as any, {
    get(_, prop) {
      if (prop === 'auth') {
        return {
          onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
          getSession: async () => ({ data: { session: null }, error: null }),
          signInWithPassword: async () => ({ data: { user: null }, error: new Error('Supabase no configurado') }),
          signOut: async () => ({ error: null }),
          updateUser: async () => ({ data: { user: null }, error: null }),
        }
      }
      return makeChain()
    }
  })
}

export const supabase = supabaseInstance

export const onAuthStateChange = (
  callback: (event: string, session: any) => void
) => {
  return supabase.auth.onAuthStateChange(callback)
}
