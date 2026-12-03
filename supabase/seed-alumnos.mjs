#!/usr/bin/env node
/**
 * SIGA · Siembra de cuentas de ejemplo (datos ficticios)
 * ----------------------------------------------------------------------------
 * Crea 1 coordinador, 2 tutores y 8 alumnos.
 *
 * Todos los nombres, correos y matrículas son inventados: no corresponden a
 * personas reales. Sirven solo para probar el sistema.
 *
 * Es idempotente: si una cuenta ya existe, no la duplica; solo completa el
 * perfil que falte.
 *
 * Requiere la secret key de Supabase porque usa la Admin API (crea usuarios en
 * auth.users). Esa llave se salta RLS: pásala por variable de entorno, nunca la
 * escribas en el repositorio.
 *
 * Uso en PowerShell:
 *   $env:SUPABASE_SECRET_KEY = "sb_secret_..."
 *   npm run seed:alumnos
 *   Remove-Item Env:SUPABASE_SECRET_KEY
 *
 * Simulación sin escribir nada:
 *   npm run seed:alumnos:dry
 */

import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

// ---------------------------------------------------------------- configuración
const PASSWORD = process.env.SEED_PASSWORD || 'Demo2026!siga'
const DRY_RUN = process.argv.includes('--dry-run')

const CUENTAS = [
  // Coordinación
  {
    email: 'coordinacion@ejemplo.mx',
    nombre: 'Elena Robledo Cárdenas',
    rol: 'coordinador',
  },

  // Tutorías
  {
    email: 'tutor.industrial@ejemplo.mx',
    nombre: 'Mauricio Escalante Vidal',
    rol: 'tutor',
  },
  {
    email: 'tutor.gestion@ejemplo.mx',
    nombre: 'Silvia Ocampo Regalado',
    rol: 'tutor',
  },

  // Alumnado de Industrial
  {
    email: 'alumno.ii.01.01@ejemplo.mx',
    nombre: 'Dafne Quintero Salas',
    rol: 'alumno',
    matricula: '22110101',
    carrera: 'Industrial',
    semestre: 1,
    tutor: 'tutor.industrial@ejemplo.mx',
  },
  {
    email: 'alumno.ii.01.02@ejemplo.mx',
    nombre: 'Iker Bermúdez Paz',
    rol: 'alumno',
    matricula: '22110102',
    carrera: 'Industrial',
    semestre: 1,
    tutor: 'tutor.industrial@ejemplo.mx',
  },
  {
    email: 'alumno.ii.03.01@ejemplo.mx',
    nombre: 'Renata Escamilla Duarte',
    rol: 'alumno',
    matricula: '22110301',
    carrera: 'Industrial',
    semestre: 3,
    tutor: 'tutor.industrial@ejemplo.mx',
  },
  {
    email: 'alumno.ii.03.02@ejemplo.mx',
    nombre: 'Ángel Bustamante Rivas',
    rol: 'alumno',
    matricula: '22110302',
    carrera: 'Industrial',
    semestre: 3,
    tutor: 'tutor.industrial@ejemplo.mx',
  },

  // Alumnado de Gestión Empresarial
  {
    email: 'alumno.ge.01.01@ejemplo.mx',
    nombre: 'Camila Nájera Solano',
    rol: 'alumno',
    matricula: '22120101',
    carrera: 'Gestión Empresarial',
    semestre: 1,
    tutor: 'tutor.gestion@ejemplo.mx',
  },
  {
    email: 'alumno.ge.01.02@ejemplo.mx',
    nombre: 'Mateo Lozano Cepeda',
    rol: 'alumno',
    matricula: '22120102',
    carrera: 'Gestión Empresarial',
    semestre: 1,
    tutor: 'tutor.gestion@ejemplo.mx',
  },
  {
    email: 'alumno.ge.03.01@ejemplo.mx',
    nombre: 'Valeria Arriaga Montiel',
    rol: 'alumno',
    matricula: '22120301',
    carrera: 'Gestión Empresarial',
    semestre: 3,
    tutor: 'tutor.gestion@ejemplo.mx',
  },
  {
    email: 'alumno.ge.03.02@ejemplo.mx',
    nombre: 'Emilio Pacheco Ferrer',
    rol: 'alumno',
    matricula: '22120302',
    carrera: 'Gestión Empresarial',
    semestre: 3,
    tutor: 'tutor.gestion@ejemplo.mx',
  },
]

// ---------------------------------------------------------------- utilidades
function cargarEnvLocal() {
  try {
    const texto = readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    for (const linea of texto.split(/\r?\n/)) {
      const match = linea.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
      if (!match) continue
      const [, clave, valor] = match
      if (!process.env[clave]) process.env[clave] = valor.replace(/^["']|["']$/g, '')
    }
  } catch {
    // Sin .env.local: se usan las variables del entorno.
  }
}

function metadatos(cuenta, tutorId) {
  return {
    nombre: cuenta.nombre,
    rol: cuenta.rol,
    ...(cuenta.matricula ? { matricula: cuenta.matricula } : {}),
    ...(cuenta.carrera ? { carrera: cuenta.carrera } : {}),
    ...(cuenta.semestre ? { semestre: String(cuenta.semestre) } : {}),
    ...(tutorId ? { tutor_id: tutorId } : {}),
  }
}

// ---------------------------------------------------------------- main
async function main() {
  cargarEnvLocal()

  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim()
  const secret = (
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  ).trim()

  console.log('SIGA · siembra de cuentas de ejemplo (datos ficticios)')
  console.log(`Cuentas: ${CUENTAS.length}`)
  console.log(`URL: ${url || '(sin definir)'}`)
  console.log(`Modo: ${DRY_RUN ? 'SIMULACIÓN (no escribe)' : 'REAL'}\n`)

  if (DRY_RUN) {
    for (const cuenta of CUENTAS) {
      const extra = cuenta.matricula
        ? `  ${cuenta.matricula}  ${cuenta.carrera} · semestre ${cuenta.semestre}  tutor: ${cuenta.tutor}`
        : ''
      console.log(`  ${cuenta.rol.padEnd(11)} ${cuenta.nombre} <${cuenta.email}>${extra}`)
    }
    console.log(`\nTotal: ${CUENTAS.length} cuentas. Contraseña temporal: ${PASSWORD}`)
    return
  }

  if (!url || url.includes('tu-proyecto')) {
    throw new Error('Falta VITE_SUPABASE_URL en .env.local o no tiene el ref real.')
  }
  if (!secret) {
    throw new Error(
      'Falta SUPABASE_SECRET_KEY. En PowerShell:\n' +
        '  $env:SUPABASE_SECRET_KEY = "sb_secret_..."\n' +
        '  npm run seed:alumnos',
    )
  }

  const admin = createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: authData, error: errorAuth } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  })
  if (errorAuth) throw new Error(`No se pudieron listar las cuentas: ${errorAuth.message}`)

  const authPorEmail = new Map()
  for (const usuario of authData?.users ?? []) {
    if (usuario.email) authPorEmail.set(usuario.email.toLowerCase(), usuario)
  }

  const resumen = { creados: 0, actualizados: 0, errores: [] }
  const idPorEmail = new Map()

  for (const cuenta of CUENTAS) {
    const existente = authPorEmail.get(cuenta.email.toLowerCase())
    let id = existente?.id ?? null
    let creadoAhora = false

    if (!id) {
      const tutorId = cuenta.tutor ? idPorEmail.get(cuenta.tutor) : null
      if (cuenta.tutor && !tutorId) {
        resumen.errores.push(`${cuenta.email}: falta el tutor ${cuenta.tutor}`)
        console.log(`  ✗ ${cuenta.nombre}: falta el tutor ${cuenta.tutor}`)
        continue
      }

      const { data, error } = await admin.auth.admin.createUser({
        email: cuenta.email,
        password: PASSWORD,
        email_confirm: true,
        user_metadata: metadatos(cuenta, tutorId),
      })

      if (error || !data?.user) {
        const mensaje = error?.message ?? 'sin respuesta'
        resumen.errores.push(`${cuenta.email}: ${mensaje}`)
        console.log(`  ✗ ${cuenta.nombre}: ${mensaje}`)
        continue
      }

      id = data.user.id
      creadoAhora = true
      resumen.creados += 1
      await new Promise((resolve) => setTimeout(resolve, 120))
    } else if (!existente.email_confirmed_at) {
      await admin.auth.admin.updateUserById(id, { email_confirm: true })
    }

    idPorEmail.set(cuenta.email, id)

    const { error: errorPerfil } = await admin.from('profiles').upsert(
      {
        id,
        nombre: cuenta.nombre,
        email: cuenta.email,
        rol: cuenta.rol,
        matricula: cuenta.matricula ?? null,
        carrera: cuenta.carrera ?? null,
        semestre: cuenta.semestre ?? null,
        tutor_id: cuenta.tutor ? (idPorEmail.get(cuenta.tutor) ?? null) : null,
        activo: true,
      },
      { onConflict: 'id' },
    )

    if (errorPerfil) {
      if (creadoAhora) await admin.auth.admin.deleteUser(id)
      resumen.errores.push(`${cuenta.email}: ${errorPerfil.message}`)
      console.log(`  ✗ ${cuenta.nombre}: ${errorPerfil.message}`)
      continue
    }

    if (!creadoAhora) resumen.actualizados += 1
    console.log(`  ${creadoAhora ? '+' : '·'} ${cuenta.rol.padEnd(11)} ${cuenta.nombre}`)
  }

  console.log('\nResumen')
  console.log(`  Cuentas creadas:      ${resumen.creados}`)
  console.log(`  Cuentas completadas:  ${resumen.actualizados}`)
  console.log(`  Errores:              ${resumen.errores.length}`)
  console.log(`  Contraseña temporal:  ${PASSWORD}`)

  if (resumen.errores.length) {
    console.log('\nErrores')
    for (const error of resumen.errores) console.log(`  - ${error}`)
    process.exitCode = 1
  }
}

main().catch((error) => {
  console.error(`\nError: ${error.message}`)
  process.exitCode = 1
})
