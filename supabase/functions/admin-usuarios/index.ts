// ============================================================================
// Edge Function: admin-usuarios
// ----------------------------------------------------------------------------
// Operaciones administrativas que requieren la service_role de Supabase:
//   - Crear cuentas institucionales (HU-02, RN-10).
//   - Restablecer contraseñas sin recuperación autónoma (RN-10).
//
// Seguridad:
//   1. Exige un JWT válido de Supabase Auth.
//   2. Verifica en public.profiles que quien invoca sea coordinador activo.
//   3. Solo entonces usa la service_role, que nunca sale del servidor.
//
// Despliegue:
//   supabase functions deploy admin-usuarios
//
// Variables disponibles automáticamente en Supabase:
//   SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
// ============================================================================

import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

type Rol = 'alumno' | 'tutor' | 'coordinador'

interface PerfilEntrada {
  nombre?: unknown
  email?: unknown
  rol?: unknown
  matricula?: unknown
  carrera?: unknown
  semestre?: unknown
  tutorId?: unknown
  tutor_id?: unknown
  telefono?: unknown
}

interface CuerpoPeticion {
  accion?: unknown
  password?: unknown
  userId?: unknown
  perfil?: PerfilEntrada
}

const json = (cuerpo: unknown, status = 200): Response =>
  new Response(JSON.stringify(cuerpo), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

const texto = (valor: unknown): string =>
  typeof valor === 'string' ? valor.trim() : valor === null || valor === undefined ? '' : String(valor).trim()

const correoValido = (correo: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)

const errorDeAuth = (mensaje: string): string => {
  const normalizado = mensaje.toLowerCase()
  if (normalizado.includes('already') || normalizado.includes('registered')) {
    return 'Ya existe una cuenta registrada con ese correo electrónico.'
  }
  if (normalizado.includes('password')) {
    return 'La contraseña no cumple los requisitos mínimos de seguridad.'
  }
  return 'No pudimos crear la cuenta en el servicio de autenticación.'
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return json({ mensaje: 'Método no permitido.' }, 405)
  }

  try {
    const authorization = req.headers.get('Authorization') ?? ''
    if (!authorization.startsWith('Bearer ')) {
      return json({ mensaje: 'Sesión no válida. Vuelve a iniciar sesión.' }, 401)
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

    if (!supabaseUrl || !anonKey || !serviceKey) {
      return json({ mensaje: 'La función no está configurada correctamente.' }, 500)
    }

    // 1. Identifica al usuario que invoca usando su propio JWT.
    const clienteUsuario = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data: authData, error: authError } = await clienteUsuario.auth.getUser()
    if (authError || !authData.user) {
      return json({ mensaje: 'Sesión no válida o expirada.' }, 401)
    }

    // 2. Verifica el rol con service_role (evita depender de RLS).
    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data: perfilSesion, error: errorPerfil } = await admin
      .from('profiles')
      .select('rol, activo')
      .eq('id', authData.user.id)
      .maybeSingle()

    if (errorPerfil) {
      return json({ mensaje: 'No pudimos verificar tus permisos.' }, 500)
    }

    if (!perfilSesion || perfilSesion.rol !== 'coordinador' || !perfilSesion.activo) {
      return json({ mensaje: 'Solo el coordinador académico puede administrar cuentas.' }, 403)
    }

    const cuerpo = (await req.json().catch(() => null)) as CuerpoPeticion | null
    if (!cuerpo) {
      return json({ mensaje: 'La petición no contiene datos válidos.' }, 400)
    }

    const accion = texto(cuerpo.accion)
    const password = texto(cuerpo.password)

    if (accion === 'crear') {
      const entrada = cuerpo.perfil ?? {}
      const nombre = texto(entrada.nombre)
      const email = texto(entrada.email).toLowerCase()
      const rol = texto(entrada.rol) as Rol

      if (nombre.length < 3) {
        return json({ mensaje: 'Escribe el nombre completo del usuario.' }, 400)
      }
      if (!correoValido(email)) {
        return json({ mensaje: 'Escribe un correo institucional válido.' }, 400)
      }
      if (!['alumno', 'tutor', 'coordinador'].includes(rol)) {
        return json({ mensaje: 'El rol indicado no es válido.' }, 400)
      }
      if (password.length < 8) {
        return json({ mensaje: 'La contraseña inicial debe tener al menos 8 caracteres.' }, 400)
      }

      const matricula = texto(entrada.matricula)
      const carrera = texto(entrada.carrera)
      const telefono = texto(entrada.telefono)
      const tutorId = texto(entrada.tutorId ?? entrada.tutor_id)
      const semestreNumero = Number(entrada.semestre)
      const semestre = Number.isInteger(semestreNumero) ? semestreNumero : null

      if (rol === 'alumno') {
        if (!matricula || !carrera || !semestre || !tutorId) {
          return json(
            { mensaje: 'Para un alumno la matrícula, la carrera, el semestre y el tutor son obligatorios.' },
            400,
          )
        }
        const { data: tutor } = await admin
          .from('profiles')
          .select('id, rol, activo')
          .eq('id', tutorId)
          .maybeSingle()

        if (!tutor || tutor.rol !== 'tutor' || !tutor.activo) {
          return json({ mensaje: 'El tutor seleccionado no existe o está inactivo.' }, 400)
        }
      }

      const metadatos = {
        nombre,
        rol,
        matricula: rol === 'alumno' ? matricula : null,
        carrera: rol === 'coordinador' ? null : carrera || null,
        semestre: rol === 'alumno' ? semestre : null,
        tutor_id: rol === 'alumno' ? tutorId : null,
        telefono: telefono || null,
      }

      const { data: creado, error: errorCreacion } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: metadatos,
      })

      if (errorCreacion || !creado.user) {
        return json(
          { mensaje: errorDeAuth(errorCreacion?.message ?? '') },
          errorCreacion?.message?.toLowerCase().includes('already') ? 409 : 400,
        )
      }

      // El trigger handle_new_user ya creó la fila; el upsert la completa.
      const { data: perfil, error: errorPerfilNuevo } = await admin
        .from('profiles')
        .upsert(
          {
            id: creado.user.id,
            nombre,
            email,
            rol,
            matricula: rol === 'alumno' ? matricula : null,
            carrera: rol === 'coordinador' ? null : carrera || null,
            semestre: rol === 'alumno' ? semestre : null,
            tutor_id: rol === 'alumno' ? tutorId : null,
            telefono: telefono || null,
            activo: true,
          },
          { onConflict: 'id' },
        )
        .select('*')
        .single()

      if (errorPerfilNuevo || !perfil) {
        // Revierte la cuenta de Auth si el perfil no se pudo guardar.
        await admin.auth.admin.deleteUser(creado.user.id)

        const duplicado =
          errorPerfilNuevo?.code === '23505' || errorPerfilNuevo?.code === '23514'
        return json(
          {
            mensaje: duplicado
              ? 'La matrícula ya está registrada o faltan datos obligatorios.'
              : 'La cuenta se creó pero no pudimos guardar el perfil. Intenta de nuevo.',
          },
          400,
        )
      }

      return json({ perfil }, 201)
    }

    if (accion === 'restablecer-password') {
      const userId = texto(cuerpo.userId)

      if (!userId) {
        return json({ mensaje: 'No se indicó el usuario.' }, 400)
      }
      if (password.length < 8) {
        return json({ mensaje: 'La contraseña debe tener al menos 8 caracteres.' }, 400)
      }

      const { data: objetivo } = await admin
        .from('profiles')
        .select('id')
        .eq('id', userId)
        .maybeSingle()

      if (!objetivo) {
        return json({ mensaje: 'El usuario ya no existe.' }, 404)
      }

      const { error: errorPassword } = await admin.auth.admin.updateUserById(userId, {
        password,
      })

      if (errorPassword) {
        return json({ mensaje: 'No pudimos restablecer la contraseña.' }, 400)
      }

      return json({ mensaje: 'Contraseña restablecida correctamente.' })
    }

    return json({ mensaje: 'Acción no reconocida.' }, 400)
  } catch (error) {
    console.error('admin-usuarios:', error)
    return json({ mensaje: 'Ocurrió un error inesperado.' }, 500)
  }
})