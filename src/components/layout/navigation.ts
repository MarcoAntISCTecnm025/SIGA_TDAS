import {
  ClipboardCheck,
  FileSpreadsheet,
  FolderClock,
  LayoutDashboard,
  Presentation,
  Settings2,
  Upload,
  User,
  Users,
  UsersRound,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Rol } from '@/types'

export interface ItemNav {
  etiqueta: string
  ruta: string
  icono: LucideIcon
  exacta?: boolean
}

export const NAVEGACION: Record<Rol, ItemNav[]> = {
  alumno: [
    { etiqueta: 'Inicio', ruta: '/alumno', icono: LayoutDashboard, exacta: true },
    { etiqueta: 'Subir constancia', ruta: '/alumno/constancias/nueva', icono: Upload },
    { etiqueta: 'Historial', ruta: '/alumno/constancias', icono: FolderClock },
    { etiqueta: 'Perfil', ruta: '/alumno/perfil', icono: User },
  ],
  tutor: [
    { etiqueta: 'Tutorados', ruta: '/tutor', icono: Users, exacta: true },
    { etiqueta: 'Talleres', ruta: '/tutor/talleres', icono: Presentation },
    { etiqueta: 'Perfil', ruta: '/tutor/perfil', icono: User },
  ],
  coordinador: [
    { etiqueta: 'Panel general', ruta: '/coordinador', icono: LayoutDashboard, exacta: true },
    { etiqueta: 'Validaciones', ruta: '/coordinador/validaciones', icono: ClipboardCheck },
    { etiqueta: 'Usuarios', ruta: '/coordinador/usuarios', icono: UsersRound },
    { etiqueta: 'Talleres', ruta: '/coordinador/talleres', icono: Presentation },
    { etiqueta: 'Reglas y catálogo', ruta: '/coordinador/reglas', icono: Settings2 },
    { etiqueta: 'Reportes', ruta: '/coordinador/reportes', icono: FileSpreadsheet },
    { etiqueta: 'Perfil', ruta: '/coordinador/perfil', icono: User },
  ],
}

/** Accesos directos de la barra inferior en móvil (máximo 4). */
export const NAVEGACION_MOVIL: Record<Rol, ItemNav[]> = {
  alumno: NAVEGACION.alumno.slice(0, 4),
  tutor: NAVEGACION.tutor.slice(0, 3),
  coordinador: NAVEGACION.coordinador.slice(0, 4),
}
