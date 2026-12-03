import { CloudOff, RotateCw } from 'lucide-react'
import { Button } from './Button'

export function ErrorState({
  mensaje = 'No pudimos cargar la información en este momento. Revisa tu conexión e intenta de nuevo.',
  onReintentar,
  compacto = false,
}: {
  mensaje?: string
  onReintentar?: () => void
  compacto?: boolean
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-4 rounded-xl border border-danger/20 bg-danger-soft/40 p-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-danger-soft text-danger">
          <CloudOff className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-semibold text-slate-900">
            {compacto ? 'No pudimos cargar esta sección' : 'Algo salió mal'}
          </p>
          <p className="mt-0.5 text-sm text-slate-600">{mensaje}</p>
        </div>
      </div>
      {onReintentar && (
        <Button
          variante="outline"
          tamano="sm"
          onClick={onReintentar}
          iconoIzquierda={<RotateCw className="h-4 w-4" aria-hidden="true" />}
          className="shrink-0"
        >
          Reintentar
        </Button>
      )}
    </div>
  )
}
