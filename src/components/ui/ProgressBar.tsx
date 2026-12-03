import { cn } from '@/lib/utils'

export interface ProgressBarProps {
  valor: number
  color?: string
  etiqueta: string
  detalle?: string
  tamano?: 'sm' | 'md'
  className?: string
}

/** Barra de progreso accesible: nunca depende solo del color. */
export function ProgressBar({
  valor,
  color = 'bg-primary',
  etiqueta,
  detalle,
  tamano = 'md',
  className,
}: ProgressBarProps) {
  const seguro = Math.min(Math.max(Math.round(valor), 0), 100)

  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-slate-700 sm:text-sm">{etiqueta}</span>
        <span className="tabular shrink-0 text-xs font-semibold text-slate-600 sm:text-sm">
          {detalle ?? `${seguro}%`}
        </span>
      </div>
      <div
        className={cn(
          'w-full overflow-hidden rounded-full bg-slate-200',
          tamano === 'sm' ? 'h-2.5' : 'h-3',
        )}
        role="progressbar"
        aria-valuenow={seguro}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={etiqueta}
      >
        <div
          className={cn('h-full rounded-full transition-all duration-500 ease-out', color)}
          style={{ width: `${seguro}%` }}
        />
      </div>
    </div>
  )
}
