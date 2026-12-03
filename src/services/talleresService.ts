import { isDemoMode, supabase } from '@/lib/supabaseClient'
import type { EstatusTaller, ParticipanteTaller, Taller, TipoCredito } from '@/types'
import { generarId } from '@/lib/utils'
import { mapTaller } from './mappers'
import { delay, store } from './demo/db'

export interface NuevoTaller {
  nombre: string
  descripcion: string
  tipoCredito: TipoCredito
  horas: number
  fechaInicio: string
  fechaFin: string
  responsableId: string
}

/** HU-09 — El tutor solo ve los suyos; el coordinador ve todos. */
export async function listarTalleresPorResponsable(responsableId: string): Promise<Taller[]> {
  if (isDemoMode) {
    await delay()
    return structuredClone(
      store.talleres
        .filter((t) => t.responsableId === responsableId)
        .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn)),
    )
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')
  const { data, error } = await supabase
    .from('talleres')
    .select('*, taller_participantes(*)')
    .eq('responsable_id', responsableId)
    .order('creado_en', { ascending: false })

  if (error) throw new Error('No pudimos cargar tus talleres.')
  return (data ?? []).map(mapTaller)
}

export async function listarTodosTalleres(): Promise<Taller[]> {
  if (isDemoMode) {
    await delay()
    return structuredClone([...store.talleres].sort((a, b) => b.creadoEn.localeCompare(a.creadoEn)))
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')
  const { data, error } = await supabase
    .from('talleres')
    .select('*, taller_participantes(*)')
    .order('creado_en', { ascending: false })

  if (error) throw new Error('No pudimos cargar los talleres.')
  return (data ?? []).map(mapTaller)
}

export async function obtenerTaller(id: string): Promise<Taller | null> {
  if (isDemoMode) {
    await delay(260)
    const taller = store.talleres.find((t) => t.id === id)
    return taller ? structuredClone(taller) : null
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')
  const { data, error } = await supabase
    .from('talleres')
    .select('*, taller_participantes(*)')
    .eq('id', id)
    .maybeSingle()

  if (error) throw new Error('No pudimos cargar el taller.')
  return data ? mapTaller(data) : null
}

function validarTaller(datos: NuevoTaller): void {
  if (!datos.nombre.trim()) throw new Error('El nombre del taller es obligatorio.')
  if (!datos.descripcion.trim()) throw new Error('Agrega una descripción del taller.')
  if (!Number.isFinite(datos.horas) || datos.horas <= 0) {
    throw new Error('Las horas acreditables deben ser mayores a cero.')
  }
  if (!datos.fechaInicio || !datos.fechaFin) {
    throw new Error('Debes indicar la fecha de inicio y de fin.')
  }
  if (datos.fechaFin < datos.fechaInicio) {
    throw new Error('La fecha de fin no puede ser anterior a la de inicio.')
  }
}

export async function crearTaller(datos: NuevoTaller): Promise<Taller> {
  validarTaller(datos)

  if (isDemoMode) {
    await delay(600)
    const taller: Taller = {
      id: generarId('t'),
      nombre: datos.nombre.trim(),
      descripcion: datos.descripcion.trim(),
      tipoCredito: datos.tipoCredito,
      horas: datos.horas,
      fechaInicio: datos.fechaInicio,
      fechaFin: datos.fechaFin,
      responsableId: datos.responsableId,
      estatus: 'abierto',
      participantes: [],
      creadoEn: new Date().toISOString(),
    }
    store.talleres.unshift(taller)
    return { ...taller }
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')
  const { data, error } = await supabase
    .from('talleres')
    .insert({
      nombre: datos.nombre.trim(),
      descripcion: datos.descripcion.trim(),
      tipo_credito: datos.tipoCredito,
      horas: datos.horas,
      fecha_inicio: datos.fechaInicio,
      fecha_fin: datos.fechaFin,
      responsable_id: datos.responsableId,
      estatus: 'abierto',
    })
    .select('*, taller_participantes(*)')
    .single()

  if (error || !data) throw new Error('No pudimos crear el taller.')
  return mapTaller(data)
}

export async function actualizarTaller(
  id: string,
  cambios: Partial<NuevoTaller>,
): Promise<Taller> {
  if (isDemoMode) {
    await delay(400)
    const taller = store.talleres.find((t) => t.id === id)
    if (!taller) throw new Error('El taller ya no existe.')
    if (taller.estatus !== 'abierto' && taller.estatus !== 'devuelto') {
      throw new Error('El taller está bloqueado y no puede editarse.')
    }
    Object.assign(taller, cambios)
    return { ...taller }
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')
  const payload: Record<string, unknown> = {}
  if (cambios.nombre !== undefined) payload.nombre = cambios.nombre
  if (cambios.descripcion !== undefined) payload.descripcion = cambios.descripcion
  if (cambios.tipoCredito !== undefined) payload.tipo_credito = cambios.tipoCredito
  if (cambios.horas !== undefined) payload.horas = cambios.horas
  if (cambios.fechaInicio !== undefined) payload.fecha_inicio = cambios.fechaInicio
  if (cambios.fechaFin !== undefined) payload.fecha_fin = cambios.fechaFin

  const { data, error } = await supabase
    .from('talleres')
    .update(payload)
    .eq('id', id)
    .select('*, taller_participantes(*)')
    .single()

  if (error || !data) throw new Error('No pudimos actualizar el taller.')
  return mapTaller(data)
}

/** HU-10 — Agrega alumnos de cualquier carrera o semestre. */
export async function agregarParticipante(tallerId: string, alumnoId: string): Promise<Taller> {
  if (isDemoMode) {
    await delay(320)
    const taller = store.talleres.find((t) => t.id === tallerId)
    if (!taller) throw new Error('El taller ya no existe.')
    if (taller.estatus !== 'abierto' && taller.estatus !== 'devuelto') {
      throw new Error('Solo puedes editar talleres abiertos o devueltos.')
    }
    if (taller.participantes.some((p) => p.alumnoId === alumnoId)) {
      throw new Error('El alumno ya está registrado en este taller.')
    }
    taller.participantes.push({ alumnoId, asistio: false, entrego: false })
    return { ...taller }
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')
  const { error } = await supabase
    .from('taller_participantes')
    .insert({ taller_id: tallerId, alumno_id: alumnoId, asistio: false, entrego: false })

  if (error) throw new Error('No pudimos agregar al participante.')
  return (await obtenerTaller(tallerId)) as Taller
}

export async function quitarParticipante(tallerId: string, alumnoId: string): Promise<Taller> {
  if (isDemoMode) {
    await delay(260)
    const taller = store.talleres.find((t) => t.id === tallerId)
    if (!taller) throw new Error('El taller ya no existe.')
    taller.participantes = taller.participantes.filter((p) => p.alumnoId !== alumnoId)
    return { ...taller }
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')
  const { error } = await supabase
    .from('taller_participantes')
    .delete()
    .eq('taller_id', tallerId)
    .eq('alumno_id', alumnoId)

  if (error) throw new Error('No pudimos quitar al participante.')
  return (await obtenerTaller(tallerId)) as Taller
}

export async function actualizarParticipante(
  tallerId: string,
  alumnoId: string,
  cambios: Pick<ParticipanteTaller, 'asistio' | 'entrego'>,
): Promise<Taller> {
  if (isDemoMode) {
    await delay(220)
    const taller = store.talleres.find((t) => t.id === tallerId)
    if (!taller) throw new Error('El taller ya no existe.')
    const participante = taller.participantes.find((p) => p.alumnoId === alumnoId)
    if (!participante) throw new Error('El participante ya no está en el taller.')
    Object.assign(participante, cambios)
    return { ...taller }
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')
  const { error } = await supabase
    .from('taller_participantes')
    .update({ asistio: cambios.asistio, entrego: cambios.entrego })
    .eq('taller_id', tallerId)
    .eq('alumno_id', alumnoId)

  if (error) throw new Error('No pudimos actualizar la asistencia.')
  return (await obtenerTaller(tallerId)) as Taller
}

/** HU-10 — Cerrar bloquea la edición y lo envía a revisión del coordinador. */
export async function cerrarTaller(id: string): Promise<Taller> {
  if (isDemoMode) {
    await delay(500)
    const taller = store.talleres.find((t) => t.id === id)
    if (!taller) throw new Error('El taller ya no existe.')
    if (!taller.participantes.length) {
      throw new Error('Agrega al menos un participante antes de cerrar el taller.')
    }
    if (taller.participantes.every((p) => !p.asistio || !p.entrego)) {
      throw new Error('Ningún participante cumple asistencia y entrega; revisa los registros.')
    }
    taller.estatus = 'pendiente'
    return { ...taller }
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')
  const { data, error } = await supabase
    .from('talleres')
    .update({ estatus: 'pendiente' })
    .eq('id', id)
    .select('*, taller_participantes(*)')
    .single()

  if (error || !data) throw new Error('No pudimos cerrar el taller.')
  return mapTaller(data)
}

function crearConstanciasDeTaller(taller: Taller, revisorId: string): void {
  const acreditados = taller.participantes.filter((p) => p.asistio && p.entrego)

  for (const participante of acreditados) {
    participante.acreditado = true
    const yaExiste = store.constancias.some(
      (c) => c.alumnoId === participante.alumnoId && c.origenTallerId === taller.id,
    )
    if (yaExiste) continue

    store.constancias.unshift({
      id: generarId('c'),
      alumnoId: participante.alumnoId,
      tipoActividad: taller.tipoCredito,
      descripcion: `Taller: ${taller.nombre}`,
      archivoNombre: 'Registro de taller',
      archivoTamano: 0,
      estatus: 'aprobada',
      creditosLiberados: [taller.tipoCredito],
      horasAcreditadas: taller.horas,
      fechaSubida: new Date().toISOString(),
      fechaRevision: new Date().toISOString(),
      revisadoPor: revisorId,
      origenTallerId: taller.id,
    })
  }
}

/** HU-11 — Acredita sin duplicados y publica en el historial del alumno. */
export async function aprobarTaller(id: string, revisorId: string): Promise<Taller> {
  if (isDemoMode) {
    await delay(700)
    const taller = store.talleres.find((t) => t.id === id)
    if (!taller) throw new Error('El taller ya no existe.')
    if (taller.estatus !== 'pendiente') {
      throw new Error('Solo se pueden aprobar talleres pendientes de aprobación.')
    }
    crearConstanciasDeTaller(taller, revisorId)
    taller.estatus = 'aprobado'
    taller.aprobadoPor = revisorId
    taller.fechaAprobacion = new Date().toISOString()
    taller.observaciones = undefined
    return { ...taller }
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')

  const taller = await obtenerTaller(id)
  if (!taller) throw new Error('El taller ya no existe.')

  const { error } = await supabase.rpc('aprobar_taller', {
    p_taller_id: id,
    p_revisor_id: revisorId,
  })

  if (error) throw new Error('No pudimos aprobar el taller.')
  return (await obtenerTaller(id)) as Taller
}

export async function devolverTaller(id: string, observaciones: string): Promise<Taller> {
  if (!observaciones.trim()) {
    throw new Error('Escribe las observaciones para devolver el taller.')
  }

  if (isDemoMode) {
    await delay(450)
    const taller = store.talleres.find((t) => t.id === id)
    if (!taller) throw new Error('El taller ya no existe.')
    taller.estatus = 'devuelto'
    taller.observaciones = observaciones.trim()
    taller.participantes.forEach((p) => {
      p.acreditado = undefined
    })
    return { ...taller }
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')
  const { data, error } = await supabase
    .from('talleres')
    .update({ estatus: 'devuelto', observaciones: observaciones.trim(), aprobado_por: null })
    .eq('id', id)
    .select('*, taller_participantes(*)')
    .single()

  if (error || !data) throw new Error('No pudimos devolver el taller.')
  return mapTaller(data)
}

export async function cambiarEstatusTaller(id: string, estatus: EstatusTaller): Promise<Taller> {
  if (isDemoMode) {
    await delay(300)
    const taller = store.talleres.find((t) => t.id === id)
    if (!taller) throw new Error('El taller ya no existe.')
    taller.estatus = estatus
    return { ...taller }
  }

  if (!supabase) throw new Error('Configuración de Supabase ausente.')
  const { data, error } = await supabase
    .from('talleres')
    .update({ estatus })
    .eq('id', id)
    .select('*, taller_participantes(*)')
    .single()

  if (error || !data) throw new Error('No pudimos actualizar el taller.')
  return mapTaller(data)
}
