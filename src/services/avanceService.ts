import { isDemoMode, supabase } from '@/lib/supabaseClient'
import type { AvanceAlumno, Constancia, ReglaConfig, TipoCredito, Usuario } from '@/types'
import { porcentaje } from '@/lib/utils'
import { mapConstancia, mapConfig } from './mappers'
import { delay, store } from './demo/db'

/**
 * HU-07 / RN-09 — Cálculo de avance por crédito y laboratorios.
 * Las barras se topan al 100 % y la alerta de riesgo compara contra el
 * mínimo configurado para el semestre del alumno.
 */
export function construirAvance(
  alumno: Pick<Usuario, 'id' | 'semestre'>,
  constancias: Constancia[],
  config: ReglaConfig,
): AvanceAlumno {
  const aprobadas = constancias.filter(
    (c) => c.alumnoId === alumno.id && c.estatus === 'aprobada',
  )

  const horas: Record<TipoCredito, number> = {
    cultural: 0,
    deportiva: 0,
    academica: 0,
  }

  let lab1 = false
  let lab2 = false

  for (const constancia of aprobadas) {
    if (constancia.tipoActividad === 'laboratorio') {
      if (constancia.laboratorio === 'lab1') lab1 = true
      if (constancia.laboratorio === 'lab2') {
        lab2 = true
        if (constancia.liberarLaboratorio1) lab1 = true
      }
      continue
    }

    const tipo = (constancia.creditosLiberados[0] ?? constancia.tipoActividad) as TipoCredito
    horas[tipo] += constancia.horasAcreditadas ?? 0
  }

  const requeridas = config.horasPorCredito
  const creditos = {
    cultural: {
      tipo: 'cultural' as const,
      horas: horas.cultural,
      requeridas,
      porcentaje: porcentaje(horas.cultural, requeridas),
    },
    deportiva: {
      tipo: 'deportiva' as const,
      horas: horas.deportiva,
      requeridas,
      porcentaje: porcentaje(horas.deportiva, requeridas),
    },
    academica: {
      tipo: 'academica' as const,
      horas: horas.academica,
      requeridas,
      porcentaje: porcentaje(horas.academica, requeridas),
    },
  }

  const totalHoras = horas.cultural + horas.deportiva + horas.academica
  const totalRequeridas = requeridas * 3
  const porcentajeTotal = porcentaje(totalHoras, totalRequeridas)
  const minimoRequerido =
    config.minimosPorSemestre[alumno.semestre ?? 1] ??
    config.minimosPorSemestre[1] ??
    0

  return {
    alumnoId: alumno.id,
    creditos,
    laboratorios: { lab1, lab2 },
    totalHoras,
    totalRequeridas,
    porcentajeTotal,
    minimoRequerido,
    enRiesgo: porcentajeTotal < minimoRequerido,
  }
}

export async function obtenerAvanceAlumno(alumnoId: string): Promise<AvanceAlumno | null> {
  if (isDemoMode) {
    await delay()
    const alumno = store.usuarios.find((u) => u.id === alumnoId)
    if (!alumno) return null
    return construirAvance(alumno, store.constancias, store.config)
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')

  const [alumno, constancias, config] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', alumnoId).maybeSingle(),
    supabase.from('constancias').select('*').eq('alumno_id', alumnoId),
    supabase.from('configuracion').select('*').eq('id', 1).single(),
  ])

  if (!alumno.data || !config.data) return null

  return construirAvance(
    { id: alumno.data.id, semestre: alumno.data.semestre ?? 1 },
    (constancias.data ?? []).map(mapConstancia),
    mapConfig(config.data),
  )
}

/** Cálculo masivo para paneles de tutor y coordinador. */
export async function calcularAvances(
  alumnos: Usuario[],
): Promise<Record<string, AvanceAlumno>> {
  if (!alumnos.length) return {}

  if (isDemoMode) {
    await delay()
    return Object.fromEntries(
      alumnos.map((alumno) => [
        alumno.id,
        construirAvance(alumno, store.constancias, store.config),
      ]),
    )
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')

  const ids = alumnos.map((a) => a.id)
  const [constancias, config] = await Promise.all([
    supabase.from('constancias').select('*').in('alumno_id', ids),
    supabase.from('configuracion').select('*').eq('id', 1).single(),
  ])

  if (config.error || !config.data) {
    throw new Error('No pudimos cargar la configuración de créditos.')
  }

  const reglas = mapConfig(config.data)
  const constanciasMapeadas = (constancias.data ?? []).map(mapConstancia)

  return Object.fromEntries(
    alumnos.map((alumno) => [
      alumno.id,
      construirAvance(alumno, constanciasMapeadas, reglas),
    ]),
  )
}
