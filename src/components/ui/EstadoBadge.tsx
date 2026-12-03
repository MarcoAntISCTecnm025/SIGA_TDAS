import { AlertTriangle, ShieldCheck } from 'lucide-react'
import { ESTATUS_CONSTANCIA, ESTATUS_TALLER } from '@/lib/constants'
import type { EstatusConstancia, EstatusTaller } from '@/types'
import { Badge } from './Badge'

export function EstadoConstanciaBadge({ estatus }: { estatus: EstatusConstancia }) {
  const config = ESTATUS_CONSTANCIA[estatus]
  return (
    <Badge tono={config.tono} punto>
      {config.label}
    </Badge>
  )
}

export function EstadoTallerBadge({ estatus }: { estatus: EstatusTaller }) {
  const config = ESTATUS_TALLER[estatus]
  return (
    <Badge tono={config.tono} punto>
      {config.label}
    </Badge>
  )
}

export function EstadoLaboratorioBadge({ liberado }: { liberado: boolean }) {
  return liberado ? (
    <Badge tono="success" icono={<ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />}>
      Liberado
    </Badge>
  ) : (
    <Badge tono="neutral" icono={<AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}>
      Pendiente
    </Badge>
  )
}

export function RiesgoBadge() {
  return (
    <Badge tono="danger" punto>
      En riesgo
    </Badge>
  )
}
