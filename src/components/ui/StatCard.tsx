import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

const TONOS = {
  primary: 'bg-primary-50 text-primary',
  accent: 'bg-accent-soft text-accent',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  purple: 'bg-purple-50 text-purple-600',
}

export function StatCard({
  titulo,
  valor,
  detalle,
  icono,
  tono = 'primary',
  className,
}: {
  titulo: string
  valor: ReactNode
  detalle?: string
  icono: ReactNode
  tono?: keyof typeof TONOS
  className?: string
}) {
  return (
    <div className={cn('app-card flex items-start gap-3.5 p-4 sm:p-5', className)}>
      <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', TONOS[tono])}>
        {icono}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-slate-500">{titulo}</p>
        <p className="tabular mt-0.5 text-xl font-bold leading-tight text-slate-900 sm:text-2xl">
          {valor}
        </p>
        {detalle && <p className="mt-0.5 truncate text-xs text-slate-500">{detalle}</p>}
      </div>
    </div>
  )
}
