import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Card({
  children,
  className,
  as: Component = 'div',
}: {
  children: ReactNode
  className?: string
  as?: 'div' | 'section' | 'article' | 'li'
}) {
  return (
    <Component className={cn('app-card', className)}>
      {children}
    </Component>
  )
}

export function CardHeader({
  titulo,
  descripcion,
  accion,
  icono,
  className,
}: {
  titulo: string
  descripcion?: string
  accion?: ReactNode
  icono?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4',
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        {icono && (
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary">
            {icono}
          </span>
        )}
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-slate-900 sm:text-lg">{titulo}</h2>
          {descripcion && <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">{descripcion}</p>}
        </div>
      </div>
      {accion && <div className="shrink-0">{accion}</div>}
    </div>
  )
}

export function CardBody({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('p-5', className)}>{children}</div>
}
