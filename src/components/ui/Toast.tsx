import { createPortal } from 'react-dom'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { TOAST_ESTILO } from '@/lib/constants'
import type { TipoToast } from '@/types'
import { cn } from '@/lib/utils'
import { useToast } from '@/context/ToastContext'

const ICONOS: Record<TipoToast, typeof Info> = {
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
  info: Info,
}

export function ToastViewport() {
  const { toasts, cerrar } = useToast()

  if (!toasts.length) return null

  return createPortal(
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-4 top-4 z-[60] flex flex-col items-center gap-2.5 sm:inset-x-auto sm:right-4 sm:items-end"
    >
      {toasts.map((toast) => {
        const Icono = ICONOS[toast.tipo]
        const estilo = TOAST_ESTILO[toast.tipo]
        return (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'pointer-events-auto flex w-full max-w-sm animate-toast-in items-start gap-3 rounded-lg border border-line border-l-4 bg-surface p-3.5 shadow-float',
              estilo.borde,
            )}
          >
            <Icono className={cn('mt-0.5 h-5 w-5 shrink-0', estilo.icono)} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className={cn('text-sm font-semibold', estilo.titulo)}>{toast.titulo}</p>
              {toast.descripcion && (
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{toast.descripcion}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => cerrar(toast.id)}
              aria-label="Cerrar notificación"
              className="-m-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )
      })}
    </div>,
    document.body,
  )
}
