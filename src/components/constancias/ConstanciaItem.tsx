import { CheckCircle2, Clock, FileText, XCircle } from 'lucide-react'
import type { Constancia } from '@/types'
import { EstadoConstanciaBadge } from '@/components/ui/EstadoBadge'
import { formatearFecha, formatearTamano, etiquetaTipoActividad } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { etiquetaCredito } from '@/lib/utils'

const ICONOS = {
  pendiente: Clock,
  aprobada: CheckCircle2,
  rechazada: XCircle,
}

const TONOS = {
  pendiente: 'bg-warning-soft text-warning',
  aprobada: 'bg-success-soft text-success',
  rechazada: 'bg-danger-soft text-danger',
}

export function ConstanciaItem({ constancia }: { constancia: Constancia }) {
  const Icono = ICONOS[constancia.estatus]

  return (
    <article className="px-4 py-4 sm:px-5">
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
            TONOS[constancia.estatus],
          )}
        >
          <Icono className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
            <p className="min-w-0 text-sm font-medium leading-snug text-slate-900">
              {constancia.descripcion}
            </p>
            <EstadoConstanciaBadge estatus={constancia.estatus} />
          </div>

          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-2xs text-slate-500">
            <span className="font-medium text-slate-600">
              {etiquetaTipoActividad(constancia.tipoActividad, constancia.laboratorio)}
            </span>
            <span aria-hidden="true">·</span>
            <span>Subida el {formatearFecha(constancia.fechaSubida)}</span>
            {constancia.tipoActividad !== 'laboratorio' && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {constancia.creditosLiberados.length > 0
                    ? `Libera ${constancia.creditosLiberados
                        .map((c) => etiquetaCredito(c))
                        .join(', ')}`
                    : 'Sin crédito asignado'}
                </span>
              </>
            )}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-2xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="max-w-[220px] truncate">{constancia.archivoNombre}</span>
            </span>
            {constancia.archivoTamano > 0 && <span>{formatearTamano(constancia.archivoTamano)}</span>}
            {constancia.estatus === 'aprobada' && constancia.horasAcreditadas ? (
              <span className="tabular font-medium text-success-dark">
                +{constancia.horasAcreditadas} hrs acreditadas
              </span>
            ) : null}
          </div>

          {constancia.estatus === 'rechazada' && constancia.motivoRechazo && (
            <div className="mt-2.5 rounded-lg border border-danger/15 bg-danger-soft/50 px-3 py-2">
              <p className="text-2xs font-semibold text-danger-dark">Motivo del rechazo</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                {constancia.motivoRechazo}
              </p>
            </div>
          )}

          {constancia.estatus === 'pendiente' && (
            <p className="mt-2 text-2xs text-warning-dark">
              En revisión por el coordinador académico.
            </p>
          )}
        </div>
      </div>
    </article>
  )
}
