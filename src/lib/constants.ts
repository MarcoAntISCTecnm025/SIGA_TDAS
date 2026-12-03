import type {
  Carrera,
  EstatusConstancia,
  EstatusTaller,
  LaboratorioId,
  Rol,
  TipoCredito,
  TipoToast,
} from '@/types'

export const CARRERAS: Carrera[] = [
  'Sistemas Computacionales',
  'Gestión Empresarial',
  'Industrial',
]

export const SEMESTRES = [1, 3, 5, 7, 9]

export const CREDITOS: {
  tipo: TipoCredito
  nombre: string
  descripcion: string
  color: string
  barra: string
}[] = [
  {
    tipo: 'cultural',
    nombre: 'Cultural',
    descripcion: 'Actividades artísticas, cívicas y de difusión',
    color: 'text-purple-600',
    barra: 'bg-purple-500',
  },
  {
    tipo: 'deportiva',
    nombre: 'Deportiva',
    descripcion: 'Disciplinas deportivas y activación física',
    color: 'text-emerald-600',
    barra: 'bg-emerald-500',
  },
  {
    tipo: 'academica',
    nombre: 'Académica',
    descripcion: 'Cursos, congresos y proyectos académicos',
    color: 'text-accent',
    barra: 'bg-accent',
  },
]

export const LABORATORIOS: {
  id: LaboratorioId
  nombre: string
  descripcion: string
}[] = [
  {
    id: 'lab1',
    nombre: 'Laboratorio 1',
    descripcion: 'Participación en la etapa local de InnovaTecNM',
  },
  {
    id: 'lab2',
    nombre: 'Laboratorio 2',
    descripcion:
      'Aprobar la etapa regional (libera ambos si hubo participación local) o participar en Proyectos Nodes',
  },
]

export const ESTATUS_CONSTANCIA: Record<
  EstatusConstancia,
  { label: string; tono: 'success' | 'warning' | 'danger' }
> = {
  pendiente: { label: 'Pendiente', tono: 'warning' },
  aprobada: { label: 'Aprobada', tono: 'success' },
  rechazada: { label: 'Rechazada', tono: 'danger' },
}

export const ESTATUS_TALLER: Record<
  EstatusTaller,
  { label: string; tono: 'success' | 'warning' | 'danger' | 'info' | 'neutral' }
> = {
  abierto: { label: 'Abierto', tono: 'info' },
  pendiente: { label: 'Pendiente de aprobación', tono: 'warning' },
  aprobado: { label: 'Aprobado', tono: 'success' },
  devuelto: { label: 'Devuelto con observaciones', tono: 'danger' },
}

export const TIPOS_ACTIVIDAD = [
  { value: 'cultural', label: 'Crédito Cultural' },
  { value: 'deportiva', label: 'Crédito Deportivo' },
  { value: 'academica', label: 'Crédito Académico' },
  { value: 'laboratorio', label: 'Laboratorio (InnovaTecNM / Nodes)' },
] as const

export const TIPOS_ARCHIVO_PERMITIDOS = [
  'application/pdf',
  'image/jpeg',
  'image/png',
]

export const TIPOS_ARCHIVO_LABEL = 'PDF, JPG o PNG'
export const TAMANO_MAXIMO_MB = 5

export const CREDITOS_TOTALES = 150 // 3 créditos × 50 horas

export const TOAST_ESTILO: Record<
  TipoToast,
  { borde: string; icono: string; titulo: string }
> = {
  success: {
    borde: 'border-l-success',
    icono: 'text-success',
    titulo: 'text-success-dark',
  },
  warning: {
    borde: 'border-l-warning',
    icono: 'text-warning',
    titulo: 'text-warning-dark',
  },
  error: {
    borde: 'border-l-danger',
    icono: 'text-danger',
    titulo: 'text-danger-dark',
  },
  info: {
    borde: 'border-l-info',
    icono: 'text-info',
    titulo: 'text-info-dark',
  },
}

export const APP_NAME = 'SIGA'
export const APP_SUBTITLE = 'Actividades Complementarias'
export const INSTITUCION = 'TecNM Campus Querétaro · Extensión Cadereyta'

export const RUTA_INICIO: Record<Rol, string> = {
  alumno: '/alumno',
  tutor: '/tutor',
  coordinador: '/coordinador',
}

export const ETIQUETA_ROL: Record<Rol, string> = {
  alumno: 'Alumno',
  tutor: 'Tutor',
  coordinador: 'Coordinador',
}
