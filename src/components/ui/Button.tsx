import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

type Variante = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success'
type Tamano = 'sm' | 'md' | 'lg' | 'icon'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante
  tamano?: Tamano
  cargando?: boolean
  iconoIzquierda?: ReactNode
  iconoDerecha?: ReactNode
  bloque?: boolean
}

const VARIANTES: Record<Variante, string> = {
  primary:
    'bg-primary text-white shadow-sm hover:bg-primary-hover active:bg-primary-900 disabled:bg-primary/50',
  secondary:
    'bg-accent text-white shadow-sm hover:bg-accent-hover active:bg-accent-hover disabled:bg-accent/50',
  outline:
    'border border-line bg-surface text-slate-700 hover:border-slate-300 hover:bg-slate-50 active:bg-slate-100',
  ghost: 'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  danger: 'bg-danger text-white shadow-sm hover:bg-danger-dark active:bg-danger-dark',
  success: 'bg-success text-white shadow-sm hover:bg-success-dark',
}

const TAMANOS: Record<Tamano, string> = {
  sm: 'min-h-[44px] gap-1.5 px-3 text-xs sm:min-h-0 sm:h-8',
  md: 'min-h-[44px] gap-2 px-4 text-sm sm:min-h-0 sm:h-10',
  lg: 'min-h-[48px] gap-2 px-5 text-sm',
  icon: 'min-h-[44px] min-w-[44px] justify-center sm:min-h-0 sm:h-9 sm:w-9',
}

export function Button({
  variante = 'primary',
  tamano = 'md',
  cargando = false,
  iconoIzquierda,
  iconoDerecha,
  bloque = false,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      className={cn(
        'inline-flex items-center justify-center rounded-lg font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
        'disabled:cursor-not-allowed disabled:opacity-70',
        VARIANTES[variante],
        TAMANOS[tamano],
        bloque && 'w-full',
        className,
      )}
      {...props}
    >
      {cargando ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        iconoIzquierda
      )}
      {tamano !== 'icon' && children}
      {!cargando && iconoDerecha}
      {tamano === 'icon' && <span className="sr-only">{children}</span>}
    </button>
  )
}
