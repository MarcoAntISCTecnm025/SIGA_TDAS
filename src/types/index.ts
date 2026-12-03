export type Rol = 'alumno' | 'tutor' | 'coordinador'

export type Carrera =
  | 'Sistemas Computacionales'
  | 'Gestión Empresarial'
  | 'Industrial'

export type TipoCredito = 'cultural' | 'deportiva' | 'academica'

export type LaboratorioId = 'lab1' | 'lab2'

export type EstatusConstancia = 'pendiente' | 'aprobada' | 'rechazada'

export type EstatusTaller = 'abierto' | 'pendiente' | 'aprobado' | 'devuelto'

export type TipoActividad = TipoCredito | 'laboratorio'

export interface Usuario {
  id: string
  nombre: string
  email: string
  rol: Rol
  matricula?: string
  carrera?: Carrera
  semestre?: number
  tutorId?: string | null
  telefono?: string
  activo: boolean
  creadoEn: string
  ultimoAcceso?: string
}

export interface Alumno extends Usuario {
  rol: 'alumno'
  matricula: string
  carrera: Carrera
  semestre: number
  tutorId: string | null
}

export interface Constancia {
  id: string
  alumnoId: string
  tipoActividad: TipoActividad
  laboratorio?: LaboratorioId
  /** RN-04: aprobar la etapa regional libera ambos laboratorios. */
  liberarLaboratorio1?: boolean
  descripcion: string
  archivoNombre: string
  archivoTamano: number
  archivoUrl?: string
  estatus: EstatusConstancia
  motivoRechazo?: string
  horasAcreditadas?: number
  creditosLiberados: TipoCredito[]
  fechaSubida: string
  fechaRevision?: string
  revisadoPor?: string
  /** Si la constancia se generó al aprobar un taller (HU-11). */
  origenTallerId?: string
}

export interface ParticipanteTaller {
  alumnoId: string
  asistio: boolean
  entrego: boolean
  acreditado?: boolean
}

export interface Taller {
  id: string
  nombre: string
  descripcion: string
  tipoCredito: TipoCredito
  horas: number
  fechaInicio: string
  fechaFin: string
  responsableId: string
  estatus: EstatusTaller
  participantes: ParticipanteTaller[]
  creadoEn: string
  aprobadoPor?: string
  fechaAprobacion?: string
  observaciones?: string
}

export interface ActividadCatalogo {
  id: string
  nombre: string
  tipo: TipoCredito
  horas: number
  activa: boolean
}

export interface ReglaConfig {
  horasPorCredito: number
  minimosPorSemestre: Record<number, number>
  catalogoActividades: ActividadCatalogo[]
  actualizadoEn: string
}

export interface AvanceCredito {
  tipo: TipoCredito
  horas: number
  requeridas: number
  porcentaje: number
}

export interface AvanceAlumno {
  alumnoId: string
  creditos: Record<TipoCredito, AvanceCredito>
  laboratorios: Record<LaboratorioId, boolean>
  totalHoras: number
  totalRequeridas: number
  porcentajeTotal: number
  minimoRequerido: number
  enRiesgo: boolean
}

export interface ArchivoValidado {
  archivo: File
  nombre: string
  tamanoMB: number
  tipo: string
}

export type TipoToast = 'success' | 'error' | 'warning' | 'info'

export interface ToastData {
  id: string
  tipo: TipoToast
  titulo: string
  descripcion?: string
}

export interface ResultadoValidacion {
  valido: boolean
  mensaje?: string
}
