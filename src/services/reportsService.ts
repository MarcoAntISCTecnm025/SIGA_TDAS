import { isDemoMode, supabase } from '@/lib/supabaseClient'
import type { Alumno, AvanceAlumno, Carrera } from '@/types'
import { construirAvance } from './avanceService'
import { mapConfig, mapConstancia, mapUsuario } from './mappers'
import { delay, store } from './demo/db'

export interface FiltrosReporte {
  carrera?: Carrera | 'todas'
  semestre?: number | 'todos'
  soloRiesgo?: boolean
}

export interface FilaReporte {
  alumno: Alumno
  avance: AvanceAlumno
  tutorNombre: string
}

/** HU-12 — Reporte de avance general filtrable (CSV). */
export async function obtenerReporteAvance(filtros: FiltrosReporte = {}): Promise<FilaReporte[]> {
  let alumnos: Alumno[]
  let filas: FilaReporte[]

  if (isDemoMode) {
    await delay(600)
    alumnos = store.usuarios.filter((u): u is Alumno => u.rol === 'alumno' && u.activo)
    filas = alumnos.map((alumno) => ({
      alumno,
      avance: construirAvance(alumno, store.constancias, store.config),
      tutorNombre:
        store.usuarios.find((u) => u.id === alumno.tutorId)?.nombre ?? 'Sin tutor',
    }))
  } else {
    if (!supabase) throw new Error('Configuración de Supabase ausente.')

    const [perfiles, constancias, config] = await Promise.all([
      supabase.from('profiles').select('*').eq('activo', true),
      supabase.from('constancias').select('*'),
      supabase.from('configuracion').select('*').eq('id', 1).single(),
    ])

    if (perfiles.error || config.error || !config.data) {
      throw new Error('No pudimos generar el reporte.')
    }

    const usuarios = (perfiles.data ?? []).map(mapUsuario)
    const reglas = mapConfig(config.data)
    const constanciasMapeadas = (constancias.data ?? []).map(mapConstancia)

    alumnos = usuarios.filter((u): u is Alumno => u.rol === 'alumno' && u.activo)
    filas = alumnos.map((alumno) => ({
      alumno,
      avance: construirAvance(alumno, constanciasMapeadas, reglas),
      tutorNombre:
        usuarios.find((u) => u.id === alumno.tutorId)?.nombre ?? 'Sin tutor',
    }))
  }

  const carrera = filtros.carrera ?? 'todas'
  const semestre = filtros.semestre ?? 'todos'

  return filas.filter(({ alumno, avance }) => {
    if (carrera !== 'todas' && alumno.carrera !== carrera) return false
    if (semestre !== 'todos' && alumno.semestre !== semestre) return false
    if (filtros.soloRiesgo && !avance.enRiesgo) return false
    return true
  })
}
