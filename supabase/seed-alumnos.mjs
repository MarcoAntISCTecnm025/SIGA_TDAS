#!/usr/bin/env node
/**
 * SIGA · Siembra de alumnos por carrera y semestre
 * ----------------------------------------------------------------------------
 * Crea 1 grupo por cada carrera y semestre, con 4 alumnos:
 *   3 carreras × 5 semestres × 4 alumnos = 60 cuentas.
 *
 * También asegura los 4 tutores y su asignación. Es idempotente: si una cuenta
 * ya existe, no la duplica; solo completa el perfil que falte.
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
const CARRERAS = [
  { nombre: 'Ingeniería Industrial', clave: 'ii', num: '11' },
  { nombre: 'Gestión Empresarial', clave: 'ge', num: '12' },
  { nombre: 'Ingeniería en Sistemas Computacionales', clave: 'isc', num: '13' },
]

const SEMESTRES = [1, 3, 5, 7, 9]
const ALUMNOS_POR_GRUPO = 4

const TUTORES = [
  { nombre: 'Cynthia Edith López', email: 'cynthia.lopez@tecnm.mx' },
  { nombre: 'Andrea Gonzales', email: 'andrea.gonzales@tecnm.mx' },
  { nombre: 'Juan Antonio Camacho', email: 'juan.camacho@tecnm.mx' },
  { nombre: 'Sayra de Santiago', email: 'sayra.santiago@tecnm.mx' },
]

const PASSWORD = process.env.SEED_PASSWORD || 'Siga2026!demo'
const DRY_RUN = process.argv.includes('--dry-run')

const NOMBRES = [
  'Marco', 'Miguel', 'Cristhian', 'Ana', 'Luis', 'Fernanda', 'Diego', 'Valeria',
  'Emiliano', 'Regina', 'Santiago', 'Camila', 'Mateo', 'Ximena', 'Sebastián',
  'Renata', 'Alejandro', 'Paola', 'Iván', 'Daniela', 'Rodrigo', 'Mariana',
  'Emmanuel', 'Lucía', 'Jorge', 'Andrea', 'Óscar', 'Natalia', 'Raúl', 'Gabriela',
]

const APELLIDOS = [
  'Martínez', 'Hernández', 'Sánchez', 'López', 'García', 'Pérez', 'Ramírez',
  'Torres', 'Flores', 'Rivera', 'Gómez', 'Díaz', 'Cruz', 'Morales', 'Ortiz',
  'Castillo', 'Romero', 'Vargas', 'Mendoza', 'Jiménez',
]

// ---------------------------------------------------------------- utilidades
const norm = (valor) =>
  String(valor ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()

const pad2 = (n) => String(n).padStart(2, '0')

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

function tutorEsperado(carrera, semestre) {
  if (carrera === 'Ingeniería Industrial') {
    return semestre <= 5 ? 'Cynthia Edith López' : 'Andrea Gonzales'
  }
  if (carrera === 'Gestión Empresarial') return 'Juan Antonio Camacho'
  return 'Sayra de Santiago'
}

function generarNombres(total) {
  const usados = new Set()
  const nombres = []
  for (let k = 0; k < total; k += 1) {
    let nombre = null
    for (let intento = 0; intento < 300 && !nombre; intento += 1) {
      const candidato = [
        NOMBRES[(k + intento * 3) % NOMBRES.length],
        APELLIDOS[(k * 7 + intento) % APELLIDOS.length],
        APELLIDOS[(k * 13 + 5 + intento) % APELLIDOS.length],
      ].join(' ')
      if (!usados.has(candidato)) nombre = candidato
    }
    if (!nombre) throw new Error('No se pudo generar un nombre único.')
    usados.add(nombre)
    nombres.push(nombre)
  }
  return nombres
}

// ---------------------------------------------------------------- plan
function construirPlan() {
  const nombres = generarNombres(CARRERAS.length * SEMESTRES.length * ALUMNOS_POR_GRUPO)
  let cursor = 0
  const grupos = []

  for (const carrera of CARRERAS) {
    for (const semestre of SEMESTRES) {
      const alumnos = []
      for (let i = 1; i <= ALUMNOS_POR_GRUPO; i += 1) {
        alumnos.push({
          nombre: nombres[cursor++],
          email: `alumno.${carrera.clave}.${pad2(semestre)}.${pad2(i)}@tecnm.mx`,
          matricula: `22${carrera.num}${pad2(semestre)}${pad2(i)}`,
          carrera: carrera.nombre,
          semestre,
          tutor: tutorEsperado(carrera.nombre, semestre),
        })
      }
      grupos.push({ carrera: carrera.nombre, semestre, alumnos })
    }
  }

  return grupos
}

// ---------------------------------------------------------------- main
async function main() {
  cargarEnvLocal()

  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim()
  const secret = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()
  const grupos = construirPlan()
  const totalAlumnos = grupos.reduce((acc, g) => acc + g.alumnos.length, 0)

  console.log('SIGA · siembra de alumnos')
  console.log(`Carreras: ${CARRERAS.length} · Semestres: ${SEMESTRES.join(', ')} · Alumnos: ${totalAlumnos}`)
  console.log(`URL: ${url || '(sin definir)'}`)
  console.log(`Modo: ${DRY_RUN ? 'SIMULACIÓN (no escribe)' : 'REAL'}\n`)

  if (DRY_RUN) {
    for (const grupo of grupos) {
      console.log(`${grupo.carrera} · semestre ${grupo.semestre} · tutor ${grupo.alumnos[0].tutor}`)
      for (const alumno of grupo.alumnos) {
        console.log(`  ${alumno.matricula}  ${alumno.nombre}  <${alumno.email}>`)
      }
    }
    console.log(`\nTotal: ${totalAlumnos} alumnos en ${grupos.length} grupos.`)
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

  // Tutores existentes (por nombre normalizado) y usuarios de Auth (por correo).
  const { data: perfiles, error: errorPerfiles } = await admin
    .from('profiles')
    .select('id, nombre, email, rol, activo')
  if (errorPerfiles) throw new Error(`No se pudieron leer los perfiles: ${errorPerfiles.message}`)

  const tutoresPorNombre = new Map()
  for (const perfil of perfiles ?? []) {
    if (perfil.rol === 'tutor') tutoresPorNombre.set(norm(perfil.nombre), perfil)
  }

  const { data: authData, error: errorAuth } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  })
  if (errorAuth) throw new Error(`No se pudieron listar las cuentas: ${errorAuth.message}`)

  const authPorEmail = new Map()
  for (const usuario of authData?.users ?? []) {
    if (usuario.email) authPorEmail.set(usuario.email.toLowerCase(), usuario)
  }

  const resumen = { creados: 0, actualizados: 0, tutoresCreados: 0, errores: [] }

  // ------------------------------------------------------------ tutores
  console.log('Tutores')
  const idTutor = new Map()

  for (const tutor of TUTORES) {
    const existente = tutoresPorNombre.get(norm(tutor.nombre))
    let id = existente?.id ?? null

    if (!id) {
      const enAuth = authPorEmail.get(tutor.email.toLowerCase())
      if (enAuth) {
        id = enAuth.id
        if (!enAuth.email_confirmed_at) {
          await admin.auth.admin.updateUserById(id, { email_confirm: true })
        }
      } else {
        const { data: creado, error } = await admin.auth.admin.createUser({
          email: tutor.email,
          password: PASSWORD,
          email_confirm: true,
          user_metadata: { nombre: tutor.nombre, rol: 'tutor' },
        })
        if (error || !creado?.user) {
          resumen.errores.push(`Tutor ${tutor.nombre}: ${error?.message ?? 'sin respuesta'}`)
          console.log(`  ✗ ${tutor.nombre}: ${error?.message ?? 'sin respuesta'}`)
          continue
        }
        id = creado.user.id
        resumen.tutoresCreados += 1
        console.log(`  + ${tutor.nombre} (cuenta creada)`)
      }
    } else {
      console.log(`  · ${tutor.nombre} (existente)`)
    }

    const { error: errorPerfil } = await admin.from('profiles').upsert(
      {
        id,
        nombre: tutor.nombre,
        email: existente?.email ?? tutor.email,
        rol: 'tutor',
        matricula: null,
        carrera: null,
        semestre: null,
        tutor_id: null,
        activo: true,
      },
      { onConflict: 'id' },
    )
    if (errorPerfil) {
      resumen.errores.push(`Perfil del tutor ${tutor.nombre}: ${errorPerfil.message}`)
      console.log(`  ✗ ${tutor.nombre}: ${errorPerfil.message}`)
      continue
    }

    idTutor.set(norm(tutor.nombre), id)
  }

  const faltantes = TUTORES.filter((t) => !idTutor.has(norm(t.nombre)))
  if (faltantes.length) {
    throw new Error(
      `Faltan tutores: ${faltantes.map((t) => t.nombre).join(', ')}. ` +
        'Revisa los nombres en public.profiles o ajusta TUTORES en el script.',
    )
  }

  // ------------------------------------------------------------ alumnos
  for (const grupo of grupos) {
    const tutor = grupo.alumnos[0].tutor
    const tutorId = idTutor.get(norm(tutor))
    console.log(`\n${grupo.carrera} · semestre ${grupo.semestre} · ${tutor}`)

    for (const alumno of grupo.alumnos) {
      const enAuth = authPorEmail.get(alumno.email.toLowerCase())
      let id = enAuth?.id ?? null
      let creadoAhora = false

      if (!id) {
        const { data, error } = await admin.auth.admin.createUser({
          email: alumno.email,
          password: PASSWORD,
          email_confirm: true,
          user_metadata: {
            nombre: alumno.nombre,
            rol: 'alumno',
            matricula: alumno.matricula,
            carrera: alumno.carrera,
            semestre: String(alumno.semestre),
            tutor_id: tutorId,
          },
        })

        if (error || !data?.user) {
          const mensaje = error?.message ?? 'sin respuesta'
          resumen.errores.push(`${alumno.email}: ${mensaje}`)
          console.log(`  ✗ ${alumno.matricula} ${alumno.nombre}: ${mensaje}`)
          continue
        }

        id = data.user.id
        creadoAhora = true
        resumen.creados += 1
        if (data.user.email_confirmed_at) authPorEmail.set(alumno.email.toLowerCase(), data.user)
        await new Promise((resolve) => setTimeout(resolve, 120))
      } else if (!enAuth.email_confirmed_at) {
        await admin.auth.admin.updateUserById(id, { email_confirm: true })
      }

      const { error: errorPerfil } = await admin.from('profiles').upsert(
        {
          id,
          nombre: alumno.nombre,
          email: alumno.email,
          rol: 'alumno',
          matricula: alumno.matricula,
          carrera: alumno.carrera,
          semestre: alumno.semestre,
          tutor_id: tutorId,
          activo: true,
        },
        { onConflict: 'id' },
      )

      if (errorPerfil) {
        // Si la cuenta se acaba de crear y el perfil no se pudo guardar,
        // se revierte para no dejar cuentas huérfanas.
        if (creadoAhora) await admin.auth.admin.deleteUser(id)
        resumen.errores.push(`${alumno.email}: ${errorPerfil.message}`)
        console.log(`  ✗ ${alumno.matricula} ${alumno.nombre}: ${errorPerfil.message}`)
        continue
      }

      if (!creadoAhora) resumen.actualizados += 1
      console.log(`  ${creadoAhora ? '+' : '·'} ${alumno.matricula}  ${alumno.nombre}`)
    }
  }

  console.log('\nResumen')
  console.log(`  Alumnos creados:      ${resumen.creados}`)
  console.log(`  Alumnos completados:  ${resumen.actualizados}`)
  console.log(`  Tutores creados:      ${resumen.tutoresCreados}`)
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
