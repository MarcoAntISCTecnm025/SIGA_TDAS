import { isDemoMode, supabase, STORAGE_BUCKET } from '@/lib/supabaseClient'
import type {
  Constancia,
  EstatusConstancia,
  LaboratorioId,
  TipoActividad,
  TipoCredito,
} from '@/types'
import { generarId } from '@/lib/utils'
import { mapConstancia } from './mappers'
import { delay, store } from './demo/db'

export interface NuevaConstancia {
  alumnoId: string
  tipoActividad: TipoActividad
  laboratorio?: LaboratorioId
  descripcion: string
  archivo: File
}

/** HU-06 — Historial del alumno, más reciente primero. */
export async function listarConstanciasAlumno(alumnoId: string): Promise<Constancia[]> {
  if (isDemoMode) {
    await delay()
    return structuredClone(
      store.constancias
        .filter((c) => c.alumnoId === alumnoId)
        .sort((a, b) => b.fechaSubida.localeCompare(a.fechaSubida)),
    )
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')
  const { data, error } = await supabase
    .from('constancias')
    .select('*')
    .eq('alumno_id', alumnoId)
    .order('fecha_subida', { ascending: false })

  if (error) throw new Error('No pudimos cargar tu historial de constancias.')
  return (data ?? []).map(mapConstancia)
}

/** Bandeja de validación del coordinador (HU-05). */
export async function listarConstancias(estatus?: EstatusConstancia): Promise<Constancia[]> {
  if (isDemoMode) {
    await delay()
    const datos = estatus
      ? store.constancias.filter((c) => c.estatus === estatus)
      : store.constancias
    return structuredClone([...datos].sort((a, b) => b.fechaSubida.localeCompare(a.fechaSubida)))
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')
  let consulta = supabase.from('constancias').select('*').order('fecha_subida', { ascending: false })
  if (estatus) consulta = consulta.eq('estatus', estatus)
  const { data, error } = await consulta
  if (error) throw new Error('No pudimos cargar las constancias.')
  return (data ?? []).map(mapConstancia)
}

/**
 * HU-04 — Sube la evidencia a un bucket privado y la deja en estatus Pendiente.
 * La validación de formato/peso ocurre antes, en el cliente.
 */
export async function crearConstancia(datos: NuevaConstancia): Promise<Constancia> {
  if (isDemoMode) {
    await delay(900)
    const constancia: Constancia = {
      id: generarId('c'),
      alumnoId: datos.alumnoId,
      tipoActividad: datos.tipoActividad,
      laboratorio: datos.laboratorio,
      descripcion: datos.descripcion.trim(),
      archivoNombre: datos.archivo.name,
      archivoTamano: datos.archivo.size,
      estatus: 'pendiente',
      creditosLiberados: [],
      fechaSubida: new Date().toISOString(),
    }
    store.constancias.push(constancia)
    return { ...constancia }
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')

  const nombreSeguro = datos.archivo.name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '-')
  const ruta = `${datos.alumnoId}/${Date.now()}-${nombreSeguro}`

  const subida = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(ruta, datos.archivo, { cacheControl: '3600', upsert: false })

  if (subida.error) {
    throw new Error('No pudimos subir tu archivo. Revisa tu conexión e intenta de nuevo.')
  }

  const { data, error } = await supabase
    .from('constancias')
    .insert({
      alumno_id: datos.alumnoId,
      tipo_actividad: datos.tipoActividad,
      laboratorio: datos.laboratorio ?? null,
      descripcion: datos.descripcion.trim(),
      archivo_nombre: datos.archivo.name,
      archivo_tamano: datos.archivo.size,
      archivo_path: ruta,
      estatus: 'pendiente',
      creditos_liberados: [],
      fecha_subida: new Date().toISOString(),
    })
    .select('*')
    .single()

  if (error || !data) {
    await supabase.storage.from(STORAGE_BUCKET).remove([ruta])
    throw new Error('El archivo se subió pero no pudimos registrar la constancia.')
  }

  return mapConstancia(data)
}

export interface DecisionRevision {
  aprobar: boolean
  revisadoPor: string
  motivoRechazo?: string
  horasAcreditadas?: number
  creditosLiberados?: TipoCredito[]
  laboratorio?: LaboratorioId
  liberarLaboratorio1?: boolean
}

/**
 * HU-05 — Aprobar (ajustando horas/créditos sugeridos) o rechazar con motivo.
 * RN-08: solo el coordinador puede ejecutar esta acción (garantizado por RLS).
 */
export async function revisarConstancia(
  id: string,
  decision: DecisionRevision,
): Promise<Constancia> {
  if (!decision.aprobar && !decision.motivoRechazo?.trim()) {
    throw new Error('Debes escribir el motivo del rechazo.')
  }

  const cambios: Partial<Constancia> = decision.aprobar
    ? {
        estatus: 'aprobada',
        motivoRechazo: undefined,
        horasAcreditadas:
          decision.laboratorio || decision.horasAcreditadas === undefined
            ? 0
            : decision.horasAcreditadas,
        creditosLiberados: decision.laboratorio
          ? []
          : (decision.creditosLiberados ?? []),
        laboratorio: decision.laboratorio,
        liberarLaboratorio1: decision.liberarLaboratorio1 ?? false,
        fechaRevision: new Date().toISOString(),
        revisadoPor: decision.revisadoPor,
      }
    : {
        estatus: 'rechazada',
        motivoRechazo: decision.motivoRechazo?.trim(),
        horasAcreditadas: undefined,
        creditosLiberados: [],
        fechaRevision: new Date().toISOString(),
        revisadoPor: decision.revisadoPor,
      }

  if (isDemoMode) {
    await delay(650)
    const indice = store.constancias.findIndex((c) => c.id === id)
    if (indice === -1) throw new Error('La constancia ya no existe.')

    if (decision.aprobar && decision.laboratorio === 'lab2') {
      // RN-04: aprobar la etapa regional libera ambos laboratorios.
      const tieneLocal = store.constancias.some(
        (c) =>
          c.alumnoId === store.constancias[indice].alumnoId &&
          c.estatus === 'aprobada' &&
          c.laboratorio === 'lab1',
      )
      cambios.liberarLaboratorio1 = tieneLocal || Boolean(decision.liberarLaboratorio1)
    }

    store.constancias[indice] = { ...store.constancias[indice], ...cambios }
    return { ...store.constancias[indice] }
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')

  const payload: Record<string, unknown> = {
    estatus: cambios.estatus,
    motivo_rechazo: cambios.motivoRechazo ?? null,
    horas_acreditadas: cambios.horasAcreditadas ?? null,
    creditos_liberados: cambios.creditosLiberados ?? [],
    liberar_laboratorio1: cambios.liberarLaboratorio1 ?? false,
    fecha_revision: cambios.fechaRevision,
    revisado_por: decision.revisadoPor,
  }

  // Solo se toca el laboratorio cuando la decisión lo indica; al rechazar se
  // conserva el laboratorio declarado por el alumno para no perder el contexto.
  if (decision.laboratorio) payload.laboratorio = decision.laboratorio

  const { data, error } = await supabase
    .from('constancias')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single()

  if (error || !data) throw new Error('No pudimos guardar la revisión.')
  return mapConstancia(data)
}

/** Genera una URL firmada temporal; el bucket nunca es público. */
export async function obtenerUrlConstancia(constancia: Constancia): Promise<string | null> {
  if (isDemoMode || !constancia.archivoUrl || !supabase) return null
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(constancia.archivoUrl, 60 * 5)

  if (error) return null
  return data.signedUrl
}

export function contarPorEstatus(
  constancias: Constancia[],
): Record<EstatusConstancia, number> {
  return constancias.reduce(
    (acumulado, constancia) => {
      acumulado[constancia.estatus] += 1
      return acumulado
    },
    { pendiente: 0, aprobada: 0, rechazada: 0 },
  )
}
