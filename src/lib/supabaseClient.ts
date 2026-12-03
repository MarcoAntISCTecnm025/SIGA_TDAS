import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim()
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()
const demoForzado = import.meta.env.VITE_DEMO_MODE === 'true'

/**
 * La aplicación funciona en dos modos:
 *  - `demo`: datos locales en memoria (útil para desarrollo y para la entrega
 *    académica cuando aún no hay proyecto de Supabase provisionado).
 *  - `supabase`: conexión real con PostgreSQL, Auth y Storage.
 */
export const isDemoMode =
  demoForzado ||
  !supabaseUrl ||
  !supabaseAnonKey ||
  supabaseUrl.includes('tu-proyecto')

export const supabase: SupabaseClient | null = isDemoMode
  ? null
  : createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })

export const STORAGE_BUCKET = 'constancias'

export const supabaseConfig = {
  url: supabaseUrl,
  hasUrl: Boolean(supabaseUrl) && !supabaseUrl.includes('tu-proyecto'),
  hasKey: Boolean(supabaseAnonKey),
}
