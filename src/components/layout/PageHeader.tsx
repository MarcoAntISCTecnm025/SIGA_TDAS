import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

export function PageHeader({
  titulo,
  descripcion,
  acciones,
  volverA,
  volverTexto = 'Volver',
}: {
  titulo: string
  descripcion?: string
  acciones?: ReactNode
  volverA?: string
  volverTexto?: string
}) {
  return (
    <div className="mb-5 sm:mb-6">
      {volverA && (
        <Link
          to={volverA}
          className="mb-2 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-primary sm:min-h-0"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {volverTexto}
        </Link>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-[1.25rem] font-bold leading-tight text-slate-900 sm:text-2xl">
            {titulo}
          </h1>
          {descripcion && (
            <p className="mt-1 max-w-2xl text-xs text-slate-500 sm:text-sm">{descripcion}</p>
          )}
        </div>
        {acciones && <div className="flex shrink-0 flex-wrap items-center gap-2">{acciones}</div>}
      </div>
    </div>
  )
}
