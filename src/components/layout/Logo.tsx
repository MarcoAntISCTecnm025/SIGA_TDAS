import { cn } from '@/lib/utils'

export function Logo({
  variante = 'oscuro',
  compacto = false,
  className,
}: {
  variante?: 'claro' | 'oscuro'
  compacto?: boolean
  className?: string
}) {
  const sobreOscuro = variante === 'claro'

  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-extrabold',
          sobreOscuro ? 'bg-white text-primary' : 'bg-primary text-white',
        )}
        aria-hidden="true"
      >
        S
      </span>
      <div className="min-w-0 leading-tight">
        <p
          className={cn(
            'text-sm font-bold tracking-wide',
            sobreOscuro ? 'text-white' : 'text-primary',
          )}
        >
          SIGA
        </p>
        {!compacto && (
          <p
            className={cn(
              'truncate text-2xs',
              sobreOscuro ? 'text-primary-200' : 'text-slate-500',
            )}
          >
            Actividades Complementarias
          </p>
        )}
      </div>
    </div>
  )
}
