import { isDemoMode, supabase } from '@/lib/supabaseClient'
import type { Usuario } from '@/types'
import { mapUsuario } from './mappers'
import { delay, store } from './demo/db'
import { DEMO_PASSWORD } from './demo/demoStore'

const DEMO_SESSION_KEY = 'siga.demo.session'

const MENSAJE_CREDENCIALES =
  'Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.'

export interface Credenciales {
  email: string
  password: string
}

/**
 * HU-01 — Inicio de sesión sin autoregistro (RN-10).
 * El mensaje de error es genérico para no revelar si el correo existe.
 */
export async function iniciarSesion({ email, password }: Credenciales): Promise<Usuario> {
  const correo = email.trim().toLowerCase()

  if (isDemoMode) {
    await delay(600)
    const usuario = store.usuarios.find((u) => u.email.toLowerCase() === correo)
    if (!usuario || password !== DEMO_PASSWORD) {
      throw new Error(MENSAJE_CREDENCIALES)
    }
    if (!usuario.activo) {
      throw new Error('Tu cuenta está inactiva. Contacta al coordinador académico.')
    }
    usuario.ultimoAcceso = new Date().toISOString()
    localStorage.setItem(DEMO_SESSION_KEY, usuario.id)
    return { ...usuario }
  }

  if (!supabase) throw new Error('La conexión con el servidor no está configurada.')

  const { data: auth, error } = await supabase.auth.signInWithPassword({
    email: correo,
    password,
  })

  if (error || !auth.user) throw new Error(MENSAJE_CREDENCIALES)

  const perfil = await obtenerPerfilPorAuthId(auth.user.id)
  if (!perfil) {
    await supabase.auth.signOut()
    throw new Error('Tu perfil no está registrado en el sistema. Contacta al coordinador.')
  }
  if (!perfil.activo) {
    await supabase.auth.signOut()
    throw new Error('Tu cuenta está inactiva. Contacta al coordinador académico.')
  }

  // RPC security definer: registra el acceso sin abrir permisos de edición
  // sobre el resto de los campos del perfil (ver supabase/schema.sql).
  await supabase.rpc('registrar_acceso')

  return perfil
}

async function obtenerPerfilPorAuthId(authId: string): Promise<Usuario | null> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authId)
    .maybeSingle()

  if (error) throw new Error('No pudimos cargar tu perfil. Intenta de nuevo.')
  return data ? mapUsuario(data) : null
}

/** Recupera la sesión activa al recargar la página. */
export async function obtenerSesionActual(): Promise<Usuario | null> {
  if (isDemoMode) {
    await delay(400)
    const id = localStorage.getItem(DEMO_SESSION_KEY)
    if (!id) return null
    const usuario = store.usuarios.find((u) => u.id === id)
    if (!usuario || !usuario.activo) {
      localStorage.removeItem(DEMO_SESSION_KEY)
      return null
    }
    return { ...usuario }
  }

  if (!supabase) return null

  const { data } = await supabase.auth.getSession()
  if (!data.session?.user) return null

  const perfil = await obtenerPerfilPorAuthId(data.session.user.id)
  if (!perfil?.activo) {
    await supabase.auth.signOut()
    return null
  }
  return perfil
}

export async function cerrarSesion(): Promise<void> {
  if (isDemoMode) {
    localStorage.removeItem(DEMO_SESSION_KEY)
    await delay(200)
    return
  }
  await supabase?.auth.signOut()
}

/** Solo para la pantalla de login en modo demostración. */
export const cuentasDemo = [
  { email: 'alumno@ejemplo.mx', rol: 'Alumno', nombre: 'Bruno Cárdenas' },
  { email: 'tutor@ejemplo.mx', rol: 'Tutor', nombre: 'Mtra. Laura Méndez' },
  { email: 'coordinador@ejemplo.mx', rol: 'Coordinador', nombre: 'Ing. Ricardo Soto' },
]
