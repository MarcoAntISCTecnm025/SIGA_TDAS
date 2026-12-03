import { isDemoMode, supabase } from '@/lib/supabaseClient'
import type { Carrera, Rol, Usuario } from '@/types'
import { generarId } from '@/lib/utils'
import { mapUsuario } from './mappers'
import { delay, store } from './demo/db'

export interface NuevoUsuario {
  nombre: string
  email: string
  rol: Rol
  password: string
  matricula?: string
  carrera?: Carrera
  semestre?: number
  tutorId?: string | null
  telefono?: string
}

export type CambiosUsuario = Partial<Omit<Usuario, 'id' | 'email' | 'creadoEn'>>

/** HU-02 — Listado completo (solo coordinador). */
export async function listarUsuarios(): Promise<Usuario[]> {
  if (isDemoMode) {
    await delay()
    return structuredClone(store.usuarios)
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('nombre', { ascending: true })

  if (error) throw new Error('No pudimos cargar los usuarios.')
  return (data ?? []).map(mapUsuario)
}

export async function listarTutores(): Promise<Usuario[]> {
  const usuarios = await listarUsuarios()
  return usuarios.filter((u) => u.rol === 'tutor' && u.activo)
}

/** Directorio de alumnos para registrar participantes de taller (cualquier carrera). */
export async function listarAlumnosActivos(): Promise<Usuario[]> {
  if (isDemoMode) {
    await delay()
    return structuredClone(
      store.usuarios.filter((u) => u.rol === 'alumno' && u.activo),
    )
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('rol', 'alumno')
    .eq('activo', true)
    .order('nombre', { ascending: true })

  if (error) throw new Error('No pudimos cargar el directorio de alumnos.')
  return (data ?? []).map(mapUsuario)
}

/** HU-08 — Un tutor solo consulta a sus tutorados. */
export async function listarTutorados(tutorId: string): Promise<Usuario[]> {
  if (isDemoMode) {
    await delay()
    return structuredClone(store.usuarios.filter((u) => u.tutorId === tutorId))
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('tutor_id', tutorId)
    .order('nombre', { ascending: true })

  if (error) throw new Error('No pudimos cargar tus tutorados.')
  return (data ?? []).map(mapUsuario)
}

export async function obtenerUsuario(id: string): Promise<Usuario | null> {
  if (isDemoMode) {
    await delay(240)
    const usuario = store.usuarios.find((u) => u.id === id)
    return usuario ? structuredClone(usuario) : null
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (error) throw new Error('No pudimos cargar el perfil solicitado.')
  return data ? mapUsuario(data) : null
}

/** RN-10: las cuentas las crea únicamente el coordinador. */
export async function crearUsuario(datos: NuevoUsuario): Promise<Usuario> {
  const correo = datos.email.trim().toLowerCase()

  if (isDemoMode) {
    await delay(600)
    if (store.usuarios.some((u) => u.email.toLowerCase() === correo)) {
      throw new Error('Ya existe una cuenta registrada con ese correo electrónico.')
    }
    const usuario: Usuario = {
      id: generarId('u'),
      nombre: datos.nombre.trim(),
      email: correo,
      rol: datos.rol,
      matricula: datos.matricula?.trim() || undefined,
      carrera: datos.carrera,
      semestre: datos.semestre,
      tutorId: datos.tutorId ?? null,
      telefono: datos.telefono?.trim() || undefined,
      activo: true,
      creadoEn: new Date().toISOString(),
    }
    store.usuarios.push(usuario)
    return { ...usuario }
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')

  const { data, error } = await supabase.functions.invoke('admin-usuarios', {
    body: { accion: 'crear', password: datos.password, perfil: { ...datos, email: correo } },
  })

  if (error) throw new Error(data?.mensaje ?? 'No pudimos crear la cuenta.')
  return mapUsuario(data.perfil)
}

/** Editar datos, rol, carrera, semestre o tutor sin perder historial (HU-02). */
export async function actualizarUsuario(id: string, cambios: CambiosUsuario): Promise<Usuario> {
  if (isDemoMode) {
    await delay(420)
    const usuario = store.usuarios.find((u) => u.id === id)
    if (!usuario) throw new Error('El usuario ya no existe.')
    Object.assign(usuario, cambios)
    return { ...usuario }
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')

  const payload: Record<string, unknown> = {}
  if (cambios.nombre !== undefined) payload.nombre = cambios.nombre
  if (cambios.rol !== undefined) payload.rol = cambios.rol
  if (cambios.matricula !== undefined) payload.matricula = cambios.matricula || null
  if (cambios.carrera !== undefined) payload.carrera = cambios.carrera || null
  if (cambios.semestre !== undefined) payload.semestre = cambios.semestre
  if (cambios.tutorId !== undefined) payload.tutor_id = cambios.tutorId || null
  if (cambios.telefono !== undefined) payload.telefono = cambios.telefono || null
  if (cambios.activo !== undefined) payload.activo = cambios.activo

  const { data, error } = await supabase
    .from('profiles')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single()

  if (error || !data) throw new Error('No pudimos actualizar al usuario.')
  return mapUsuario(data)
}

/** Baja lógica: conserva intacto el historial académico (RN-11). */
export async function darDeBaja(id: string, activo: boolean): Promise<Usuario> {
  return actualizarUsuario(id, { activo })
}

/** RN-10 — El coordinador restablece contraseñas, sin recuperación autónoma. */
export async function restablecerContrasena(id: string, password: string): Promise<void> {
  if (password.length < 8) {
    throw new Error('La contraseña debe tener al menos 8 caracteres.')
  }

  if (isDemoMode) {
    await delay(500)
    if (!store.usuarios.some((u) => u.id === id)) {
      throw new Error('El usuario ya no existe.')
    }
    return
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')

  const { data, error } = await supabase.functions.invoke('admin-usuarios', {
    body: { accion: 'restablecer-password', userId: id, password },
  })

  if (error) throw new Error(data?.mensaje ?? 'No pudimos restablecer la contraseña.')
}
