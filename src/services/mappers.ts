import type {
  Constancia,
  LaboratorioId,
  ParticipanteTaller,
  ReglaConfig,
  Taller,
  Usuario,
} from '@/types'

/* Mapeadores fila (snake_case, PostgreSQL) → modelo de dominio (camelCase). */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Fila = Record<string, any>

export function mapUsuario(fila: Fila): Usuario {
  return {
    id: fila.id,
    nombre: fila.nombre,
    email: fila.email,
    rol: fila.rol,
    matricula: fila.matricula ?? undefined,
    carrera: fila.carrera ?? undefined,
    semestre: fila.semestre ?? undefined,
    tutorId: fila.tutor_id ?? null,
    telefono: fila.telefono ?? undefined,
    activo: fila.activo ?? true,
    creadoEn: fila.creado_en,
    ultimoAcceso: fila.ultimo_acceso ?? undefined,
  }
}

export function mapConstancia(fila: Fila): Constancia {
  return {
    id: fila.id,
    alumnoId: fila.alumno_id,
    tipoActividad: fila.tipo_actividad,
    laboratorio: (fila.laboratorio as LaboratorioId | null) ?? undefined,
    liberarLaboratorio1: fila.liberar_laboratorio1 ?? false,
    descripcion: fila.descripcion,
    archivoNombre: fila.archivo_nombre,
    archivoTamano: fila.archivo_tamano ?? 0,
    archivoUrl: fila.archivo_path ?? undefined,
    estatus: fila.estatus,
    motivoRechazo: fila.motivo_rechazo ?? undefined,
    horasAcreditadas: fila.horas_acreditadas ?? undefined,
    creditosLiberados: fila.creditos_liberados ?? [],
    fechaSubida: fila.fecha_subida,
    fechaRevision: fila.fecha_revision ?? undefined,
    revisadoPor: fila.revisado_por ?? undefined,
    origenTallerId: fila.origen_taller_id ?? undefined,
  }
}

export function mapParticipante(fila: Fila): ParticipanteTaller {
  return {
    alumnoId: fila.alumno_id,
    asistio: fila.asistio ?? false,
    entrego: fila.entrego ?? false,
    acreditado: fila.acreditado ?? undefined,
  }
}

export function mapTaller(fila: Fila): Taller {
  const participantes = Array.isArray(fila.taller_participantes)
    ? fila.taller_participantes.map(mapParticipante)
    : []

  return {
    id: fila.id,
    nombre: fila.nombre,
    descripcion: fila.descripcion,
    tipoCredito: fila.tipo_credito,
    horas: fila.horas,
    fechaInicio: fila.fecha_inicio,
    fechaFin: fila.fecha_fin,
    responsableId: fila.responsable_id,
    estatus: fila.estatus,
    participantes,
    creadoEn: fila.creado_en,
    aprobadoPor: fila.aprobado_por ?? undefined,
    fechaAprobacion: fila.fecha_aprobacion ?? undefined,
    observaciones: fila.observaciones ?? undefined,
  }
}

export function mapConfig(fila: Fila, catalogo: Fila[] = []): ReglaConfig {
  return {
    horasPorCredito: fila.horas_por_credito ?? 50,
    minimosPorSemestre: fila.minimos_por_semestre ?? {},
    actualizadoEn: fila.actualizado_en,
    catalogoActividades: catalogo.map((actividad) => ({
      id: actividad.id,
      nombre: actividad.nombre,
      tipo: actividad.tipo,
      horas: actividad.horas,
      activa: actividad.activa,
    })),
  }
}
