import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type TonoBadge = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'primary'

const TONOS: Record<TonoBadge, string> = {
  success: 'bg-success-soft text-success-dark border-success/20',
  warning: 'bg-warning-soft text-warning-dark border-warning/20',
  danger: 'bg-danger-soft text-danger-dark border-danger/20',
  info: 'bg-info-soft text-info-dark border-info/20',
  neutral: 'bg-slate-100 text-slate-600 border-slate-200',
  primary: 'bg-primary-50 text-primary border-primary-200',
}

const PUNTOS: Record<TonoBadge, string> = {
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
  neutral: 'bg-slate-400',
  primary: 'bg-primary',
}

export interface BadgeProps {
  children: ReactNode
  tono?: TonoBadge
  punto?: boolean
  icono?: ReactNode
  className?: string
}

export function Badge({ children, tono = 'neutral', punto = false, icono, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        TONOS[tono],
        className,
      )}
    >
      {punto && <span className={cn('h-1.5 w-1.5 rounded-full', PUNTOS[tono])} aria-hidden="true" />}
      {icono}
      {children}
    </span>
  )
}
