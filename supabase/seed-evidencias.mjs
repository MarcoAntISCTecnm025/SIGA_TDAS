/**
 * Genera evidencias PDF de ejemplo para las constancias del seed y las sube
 * al bucket privado `constancias` en la carpeta de cada alumno.
 *
 * Uso:
 *   node supabase/seed-evidencias.mjs
 *
 * Requiere VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env.local.
 * La contraseña de las cuentas del seed es Demo2026!siga.
 */
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'

const env = Object.fromEntries(
  readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    .split(/\r?\n/)
    .filter((linea) => linea && !linea.trim().startsWith('#') && linea.includes('='))
    .map((linea) => {
      const i = linea.indexOf('=')
      return [linea.slice(0, i).trim(), linea.slice(i + 1).trim()]
    }),
)

const URL_BASE = env.VITE_SUPABASE_URL
const KEY = env.VITE_SUPABASE_ANON_KEY
const PASSWORD = 'Demo2026!siga'

if (!URL_BASE || !KEY) {
  console.error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY en .env.local')
  process.exit(1)
}

// ---------------------------------------------------------------------------
// Generador mínimo de PDF (una página A4, Helvetica, sin acentos)
// ---------------------------------------------------------------------------
function escapar(texto) {
  return texto.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
}

function generarPdf({ nombre, matricula, actividad, horas, fecha, folio }) {
  const lineas = []
  let y = 760

  const texto = (fuente, tamano, x, yy, contenido) => {
    lineas.push(`BT /${fuente} ${tamano} Tf 1 0 0 1 ${x} ${yy} Tm (${escapar(contenido)}) Tj ET`)
  }
  const centrado = (fuente, tamano, contenido, yy) => {
    const ancho = contenido.length * tamano * (fuente === 'F2' ? 0.56 : 0.5)
    texto(fuente, tamano, 297 - ancho / 2, yy, contenido)
  }

  // Marco
  lineas.push('0.09 0.23 0.45 RG 2.5 w 36 36 523 770 re S')
  lineas.push('0.09 0.23 0.45 RG 0.8 w 44 44 507 754 re S')

  centrado('F2', 15, 'TECNOLOGICO NACIONAL DE MEXICO', 730)
  centrado('F1', 11, 'Campus Queretaro - Extension Cadereyta de Montes', 710)
  centrado('F1', 9, 'Sistema de Seguimiento de Actividades Complementarias y Laboratorios', 694)
  lineas.push('0.09 0.23 0.45 RG 1 w 150 676 m 445 676 l S')

  centrado('F2', 22, 'CONSTANCIA', 630)
  centrado('F1', 10, 'DE PARTICIPACION', 612)

  y = 560
  texto('F1', 12, 80, y, 'Se otorga la presente constancia a:')
  centrado('F2', 17, nombre.toUpperCase(), y - 38)
  lineas.push('0.55 0.58 0.65 RG 0.7 w 120 ' + (y - 50) + ' m 475 ' + (y - 50) + ' l S')
  texto('F1', 10, 80, y - 72, 'Matricula: ' + matricula)

  y = 430
  texto('F1', 12, 80, y, 'Por su participacion en la actividad:')
  centrado('F2', 14, actividad.toUpperCase(), y - 30)
  centrado(
    'F1',
    12,
    horas ? 'con una duracion de ' + horas + ' horas.' : 'Actividad sin horas acreditadas.',
    y - 56,
  )

  y = 330
  texto('F1', 12, 80, y, 'La cual contribuye a la formacion integral del estudiante y')
  texto('F1', 12, 80, y - 18, 'acredita horas del programa de Actividades Complementarias.')
  texto('F1', 12, 80, y - 54, 'Expedida en Cadereyta de Montes, Queretaro, el ' + fecha + '.')

  // Firmas
  lineas.push('0.1 0.1 0.1 RG 0.8 w 90 170 m 250 170 l S')
  lineas.push('0.1 0.1 0.1 RG 0.8 w 345 170 m 505 170 l S')
  centrado('F1', 9, 'Coordinacion Academica', 152)
  centrado('F1', 9, 'Extension Cadereyta', 152)
  texto('F1', 9, 170, 138, 'Elena Robledo Cardenas')
  texto('F1', 9, 425, 138, 'Direccion de la Extension')

  texto('F1', 8, 80, 70, 'Folio: ' + folio)
  texto('F1', 8, 380, 70, 'Documento de ejemplo generado para pruebas del sistema.')

  const stream = lineas.join('\n')
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    `<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`,
  ]

  let pdf = '%PDF-1.4\n'
  const offsets = [0]
  objetos.forEach((objeto, indice) => {
    offsets.push(Buffer.byteLength(pdf, 'latin1'))
    pdf += `${indice + 1} 0 obj\n${objeto}\nendobj\n`
  })
  const inicioXref = Buffer.byteLength(pdf, 'latin1')
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`
  for (let i = 1; i <= objetos.length; i += 1) {
    pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n'
  }
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${inicioXref}\n%%EOF\n`
  return Buffer.from(pdf, 'latin1')
}

// ---------------------------------------------------------------------------
// Cliente REST mínimo
// ---------------------------------------------------------------------------
async function iniciarSesion(email) {
  const res = await fetch(`${URL_BASE}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: PASSWORD }),
  })
  const data = await res.json()
  if (!data.access_token) throw new Error(`No se pudo entrar como ${email}: ${JSON.stringify(data)}`)
  return data
}

async function subirArchivo(sesion, ruta, contenido, tipo) {
  const res = await fetch(`${URL_BASE}/storage/v1/object/constancias/${ruta}`, {
    method: 'POST',
    headers: {
      apikey: KEY,
      Authorization: `Bearer ${sesion.access_token}`,
      'Content-Type': tipo,
      'x-upsert': 'true',
    },
    body: contenido,
  })
  if (!res.ok) {
    throw new Error(`Fallo al subir ${ruta}: ${res.status} ${await res.text()}`)
  }
}

async function api(sesion, ruta, opciones = {}) {
  const { headers: extras, ...resto } = opciones
  const res = await fetch(`${URL_BASE}/rest/v1/${ruta}`, {
    ...resto,
    headers: {
      apikey: KEY,
      Authorization: `Bearer ${sesion.access_token}`,
      'Content-Type': 'application/json',
      ...extras,
    },
  })
  const texto = await res.text()
  if (!res.ok) throw new Error(`REST ${ruta}: ${res.status} ${texto}`)
  return texto ? JSON.parse(texto) : null
}

// ---------------------------------------------------------------------------
// Evidencias a generar
// ---------------------------------------------------------------------------
const evidencias = [
  {
    email: 'alumno.ii.03.01@ejemplo.mx',
    descripcion: 'Taller de Danza Folclórica',
    archivo: 'constancia-taller-danza.pdf',
    horas: 20,
    fecha: '26 de noviembre de 2026',
  },
  {
    email: 'alumno.ge.03.01@ejemplo.mx',
    descripcion: 'Taller de Danza Folclórica',
    archivo: 'constancia-taller-danza.pdf',
    horas: 20,
    fecha: '27 de noviembre de 2026',
  },
  {
    email: 'alumno.ii.03.02@ejemplo.mx',
    descripcion: 'Etapa regional InnovaTecNM',
    archivo: 'constancia-innova-regional.pdf',
    horas: 0,
    fecha: '27 de noviembre de 2026',
  },
]

const coordinador = await iniciarSesion('coordinacion@ejemplo.mx')

for (const evidencia of evidencias) {
  const alumno = await iniciarSesion(evidencia.email)
  const perfil = await api(alumno, `profiles?select=id,nombre,matricula&id=eq.${alumno.user.id}`)
  const datos = perfil[0]
  if (!datos) throw new Error(`Sin perfil para ${evidencia.email}`)

  const pdf = generarPdf({
    nombre: datos.nombre,
    matricula: datos.matricula ?? '',
    actividad: evidencia.descripcion,
    horas: evidencia.horas || 0,
    fecha: evidencia.fecha,
    folio: `SIGA-${randomUUID().slice(0, 8).toUpperCase()}`,
  })

  const ruta = `${datos.id}/${Date.now()}-${evidencia.archivo}`
  await subirArchivo(alumno, ruta, pdf, 'application/pdf')

  const actualizadas = await api(
    coordinador,
    `constancias?alumno_id=eq.${datos.id}&descripcion=eq.${encodeURIComponent(evidencia.descripcion)}`,
    {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        archivo_path: ruta,
        archivo_nombre: evidencia.archivo,
        archivo_tamano: pdf.length,
      }),
    },
  )

  console.log(`${evidencia.email} · ${evidencia.descripcion} → ${ruta} (${pdf.length} bytes, ${actualizadas.length} fila/s)`)
}

console.log('Evidencias listas.')
