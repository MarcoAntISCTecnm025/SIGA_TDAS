import { isDemoMode, supabase } from '@/lib/supabaseClient'
import type { ActividadCatalogo, ReglaConfig, TipoCredito } from '@/types'
import { mapConfig } from './mappers'
import { delay, store } from './demo/db'
import { configDemo } from './demo/demoStore'
import { generarId } from '@/lib/utils'

/** HU-03 — Configuración vigente de reglas, catálogo y mínimos. */
export async function obtenerConfiguracion(): Promise<ReglaConfig> {
  if (isDemoMode) {
    await delay()
    return structuredClone(store.config)
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')

  const [config, catalogo] = await Promise.all([
    supabase.from('configuracion').select('*').eq('id', 1).single(),
    supabase.from('catalogo_actividades').select('*').order('nombre'),
  ])

  if (config.error || !config.data) {
    throw new Error('No pudimos cargar las reglas del sistema.')
  }

  return mapConfig(config.data, catalogo.data ?? [])
}

export interface CambiosReglas {
  horasPorCredito: number
  minimosPorSemestre: Record<number, number>
}

/** Aplica reglas nuevas sin alterar lo ya aprobado (HU-03). */
export async function actualizarReglas(cambios: CambiosReglas): Promise<ReglaConfig> {
  if (isDemoMode) {
    await delay(450)
    store.config = {
      ...store.config,
      ...cambios,
      actualizadoEn: new Date().toISOString(),
    }
    return structuredClone(store.config)
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')

  const { error } = await supabase
    .from('configuracion')
    .update({
      horas_por_credito: cambios.horasPorCredito,
      minimos_por_semestre: cambios.minimosPorSemestre,
      actualizado_en: new Date().toISOString(),
    })
    .eq('id', 1)

  if (error) throw new Error('No pudimos guardar las reglas. Intenta de nuevo.')
  return obtenerConfiguracion()
}

export interface NuevaActividad {
  nombre: string
  tipo: TipoCredito
  horas: number
}

export async function crearActividad(datos: NuevaActividad): Promise<ActividadCatalogo> {
  const actividad: ActividadCatalogo = {
    id: generarId('act'),
    ...datos,
    activa: true,
  }

  if (isDemoMode) {
    await delay(320)
    store.config.catalogoActividades.push(actividad)
    store.config.actualizadoEn = new Date().toISOString()
    return { ...actividad }
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')

  const { data, error } = await supabase
    .from('catalogo_actividades')
    .insert({ nombre: datos.nombre, tipo: datos.tipo, horas: datos.horas, activa: true })
    .select('*')
    .single()

  if (error || !data) throw new Error('No pudimos crear la actividad del catálogo.')

  return { id: data.id, nombre: data.nombre, tipo: data.tipo, horas: data.horas, activa: data.activa }
}

export async function alternarActividad(id: string, activa: boolean): Promise<void> {
  if (isDemoMode) {
    await delay(220)
    const actividad = store.config.catalogoActividades.find((a) => a.id === id)
    if (actividad) actividad.activa = activa
    return
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')
  const { error } = await supabase
    .from('catalogo_actividades')
    .update({ activa })
    .eq('id', id)
  if (error) throw new Error('No pudimos actualizar la actividad.')
}

export function minimosPorDefecto(): Record<number, number> {
  return { ...configDemo.minimosPorSemestre }
}
