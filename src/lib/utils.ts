import type { LaboratorioId, ResultadoValidacion, TipoActividad, TipoCredito } from '@/types'
import { TAMANO_MAXIMO_MB, TIPOS_ARCHIVO_LABEL, TIPOS_ARCHIVO_PERMITIDOS } from './constants'

/** Une clases condicionales evitando dependencias extra. */
export function cn(...clases: (string | false | null | undefined)[]): string {
  return clases.filter(Boolean).join(' ')
}

export function clamp(valor: number, min = 0, max = 100): number {
  return Math.min(Math.max(valor, min), max)
}

export function porcentaje(horas: number, requeridas: number): number {
  if (requeridas <= 0) return 0
  return Math.round(clamp((horas / requeridas) * 100))
}

const formatoFecha = new Intl.DateTimeFormat('es-MX', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

const formatoFechaHora = new Intl.DateTimeFormat('es-MX', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatearFecha(iso?: string | null): string {
  if (!iso) return '—'
  const fecha = new Date(`${iso.length === 10 ? `${iso}T12:00:00` : iso}`)
  if (Number.isNaN(fecha.getTime())) return '—'
  return formatoFecha.format(fecha)
}

export function formatearFechaHora(iso?: string | null): string {
  if (!iso) return '—'
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return '—'
  return formatoFechaHora.format(fecha)
}

export function fechaHoyISO(): string {
  return new Date().toISOString().slice(0, 10)
}

export function formatearHoras(horas: number): string {
  return `${horas} ${horas === 1 ? 'hr' : 'hrs'}`
}

export function formatearTamano(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function iniciales(nombre: string): string {
  return nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte.charAt(0).toUpperCase())
    .join('')
}

const TONOS_AVATAR = [
  'bg-primary-100 text-primary',
  'bg-accent-soft text-accent-hover',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-purple-100 text-purple-700',
  'bg-rose-100 text-rose-700',
]

export function tonoAvatar(seeds: string): string {
  let total = 0
  for (let i = 0; i < seeds.length; i += 1) total += seeds.charCodeAt(i)
  return TONOS_AVATAR[total % TONOS_AVATAR.length]
}

export function etiquetaCredito(tipo: TipoCredito): string {
  const mapa: Record<TipoCredito, string> = {
    cultural: 'Cultural',
    deportiva: 'Deportiva',
    academica: 'Académica',
  }
  return mapa[tipo]
}

export function etiquetaTipoActividad(
  tipo: TipoActividad,
  laboratorio?: LaboratorioId,
): string {
  if (tipo === 'laboratorio') {
    return laboratorio === 'lab2' ? 'Laboratorio 2' : 'Laboratorio 1'
  }
  return `Crédito ${etiquetaCredito(tipo)}`
}

/**
 * Validación en cliente ANTES de subir archivos a Storage (HU-04).
 * Acepta PDF/JPG/PNG y un máximo de 5 MB.
 */
export function validarArchivo(archivo: File): ResultadoValidacion {
  if (!TIPOS_ARCHIVO_PERMITIDOS.includes(archivo.type)) {
    return {
      valido: false,
      mensaje: `Formato no permitido. Sube un archivo ${TIPOS_ARCHIVO_LABEL}.`,
    }
  }

  const limite = TAMANO_MAXIMO_MB * 1024 * 1024
  if (archivo.size > limite) {
    return {
      valido: false,
      mensaje: `El archivo pesa ${formatearTamano(archivo.size)} y el máximo permitido es ${TAMANO_MAXIMO_MB} MB.`,
    }
  }

  if (archivo.size === 0) {
    return { valido: false, mensaje: 'El archivo está vacío. Selecciona otro documento.' }
  }

  return { valido: true }
}

export function generarId(prefijo: string): string {
  return `${prefijo}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export function normalizarBusqueda(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export function descargarCSV(
  nombreArchivo: string,
  encabezados: string[],
  filas: (string | number)[][],
  metadatos?: (string | number)[][],
): void {
  const escapar = (valor: string | number) => `"${String(valor).replace(/"/g, '""')}"`
  const contenido = [...(metadatos ?? []), encabezados, ...filas]
    .map((fila) => fila.map(escapar).join(','))
    .join('\r\n')

  // BOM para que Excel respete acentos y ñ.
  const blob = new Blob([`\uFEFF${contenido}`], {
    type: 'text/csv;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombreArchivo
  document.body.appendChild(enlace)
  enlace.click()
  document.body.removeChild(enlace)
  URL.revokeObjectURL(url)
}

export function pctLaboratorios(labs: Record<string, boolean>): number {
  const valores = Object.values(labs)
  if (!valores.length) return 0
  return Math.round((valores.filter(Boolean).length / valores.length) * 100)
}
